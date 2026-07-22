import { Types } from "mongoose";
import { logger } from "../common/logger";
import { NotFoundError, ValidationError } from "../common/errors";
import {
  CreateTransactionInput,
  TransactionDocument,
  UpdateTransactionInput,
  TRANSACTION_CATEGORIES,
} from "./transaction.model";
import {
  transactionRepository,
  TenantScope,
  TransactionRepository,
} from "./transaction.repository";

/**
 * Validate an amountCents value beyond what Mongoose schema validation
 * already enforces. Throws a {@link ValidationError} on failure.
 */
function assertValidAmount(amountCents: number | undefined): void {
  if (amountCents === undefined) return;
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new ValidationError("amountCents must be a non-negative integer.", {
      amountCents: "must be a non-negative integer number of minor currency units",
    });
  }
}

/** Validate that `category`, if provided, is one of the supported categories. */
function assertValidCategory(category: string | undefined): void {
  if (category === undefined) return;
  if (!(TRANSACTION_CATEGORIES as readonly string[]).includes(category)) {
    throw new ValidationError("Invalid transaction category.", {
      category: `must be one of: ${TRANSACTION_CATEGORIES.join(", ")}`,
    });
  }
}

/** Validate that `id` is a well-formed Mongo ObjectId string. */
function assertValidObjectId(id: string, fieldName = "id"): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new ValidationError(`Invalid ${fieldName}.`, { [fieldName]: "must be a valid ObjectId" });
  }
}

/**
 * Business-logic layer for transactions. Performs input validation,
 * authorization scoping, logging, and error translation, delegating all
 * persistence concerns to {@link TransactionRepository}.
 */
/**
 * Service layer for managing transaction resources within a tenant/user scope.
 *
 * Encapsulates business validation, logging, and delegation to the
 * {@link TransactionRepository} for all CRUD operations on transactions,
 * ensuring that all data access is properly scoped to prevent cross-tenant
 * or cross-user data leakage.
 */
export class TransactionService {
  constructor(private readonly repository: TransactionRepository = transactionRepository) {}

  /**
   * Create a new transaction for the given tenant/user.
   * @throws {ValidationError} if the payload fails business validation.
   */
  async createTransaction(
    scope: TenantScope,
    data: CreateTransactionInput,
  ): Promise<TransactionDocument> {
    assertValidAmount(data.amountCents);
    assertValidCategory(data.category);

    try {
      const transaction = await this.repository.create(scope, data);
      logger.info("Transaction created", {
        transactionId: transaction._id.toString(),
        userId: scope.userId.toString(),
        tenantId: scope.tenantId.toString(),
      });
      return transaction;
    } catch (err) {
      logger.error("Failed to create transaction", {
        userId: scope.userId.toString(),
        tenantId: scope.tenantId.toString(),
        error: err instanceof Error ? err.message : err,
      });
      throw err;
    }
  }

  /**
   * Get all transactions for a specific user within a tenant, most recent first.
   */
  /**
   * Retrieves all transactions belonging to a user within the given tenant scope.
   *
   * @param scope - The tenant scope containing the user identifier used to filter transactions.
   * @returns A promise that resolves to an array of transaction documents belonging to the user.
   */
  async getTransactionsByUser(scope: TenantScope): Promise<TransactionDocument[]> {
    const transactions = await this.repository.findAllByUser(scope);
    logger.debug("Fetched transactions for user", {
      userId: scope.userId.toString(),
      count: transactions.length,
    });
    return transactions;
  }

  /**
   * Get a single transaction by id, scoped to the tenant/user so callers cannot
   * access another tenant's or another user's data by guessing an id.
   * @throws {ValidationError} if `transactionId` is not a valid ObjectId.
   * @throws {NotFoundError} if no matching transaction exists.
   */
  async getTransactionById(
    scope: TenantScope,
    transactionId: string,
  ): Promise<TransactionDocument> {
    assertValidObjectId(transactionId, "transactionId");

    const transaction = await this.repository.findById(scope, transactionId);
    if (!transaction) {
      logger.warn("Transaction not found", {
        transactionId,
        userId: scope.userId.toString(),
      });
      throw new NotFoundError("Transaction not found.");
    }
    return transaction;
  }

  /**
   * Update a transaction, scoped to the tenant/user.
   * @throws {ValidationError} if `transactionId` or the payload is invalid.
   * @throws {NotFoundError} if no matching transaction exists.
   */
  async updateTransaction(
    scope: TenantScope,
    transactionId: string,
    updates: UpdateTransactionInput,
  ): Promise<TransactionDocument> {
    assertValidObjectId(transactionId, "transactionId");
    assertValidAmount(updates.amountCents);
    assertValidCategory(updates.category);

    if (Object.keys(updates).length === 0) {
      throw new ValidationError("No update fields provided.");
    }

    const transaction = await this.repository.updateById(scope, transactionId, updates);
    if (!transaction) {
      logger.warn("Attempted to update non-existent transaction", {
        transactionId,
        userId: scope.userId.toString(),
      });
      throw new NotFoundError("Transaction not found.");
    }

    logger.info("Transaction updated", {
      transactionId,
      userId: scope.userId.toString(),
    });
    return transaction;
  }

  /**
   * Delete a single transaction, scoped to the tenant/user.
   * @throws {ValidationError} if `transactionId` is not a valid ObjectId.
   * @throws {NotFoundError} if no matching transaction exists.
   */
  async deleteTransaction(scope: TenantScope, transactionId: string): Promise<void> {
    assertValidObjectId(transactionId, "transactionId");

    const deleted = await this.repository.deleteById(scope, transactionId);
    if (!deleted) {
      logger.warn("Attempted to delete non-existent transaction", {
        transactionId,
        userId: scope.userId.toString(),
      });
      throw new NotFoundError("Transaction not found.");
    }

    logger.info("Transaction deleted", {
      transactionId,
      userId: scope.userId.toString(),
    });
  }

  /**
   * Delete all transactions for a specific user within a tenant.
   * @returns the number of deleted transactions.
   */
  async deleteAllTransactions(scope: TenantScope): Promise<number> {
    const count = await this.repository.deleteAllByUser(scope);
    logger.info("All transactions deleted for user", {
      userId: scope.userId.toString(),
      count,
    });
    return count;
  }
}

export const transactionService = new TransactionService();
export default transactionService;
export type { TenantScope };
