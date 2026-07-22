import { Types, QueryFilter } from "mongoose";
import {
  Transaction,
  TransactionDocument,
  CreateTransactionInput,
  UpdateTransactionInput,
  ITransaction,
} from "./transaction.model";

/**
 * Scope that every repository query is filtered by, to enforce multi-tenant
 * and per-user data isolation directly at the data-access layer.
 */
export interface TenantScope {
  tenantId: Types.ObjectId | string;
  userId: Types.ObjectId | string;
}

/**
 * Data-access layer for the Transaction collection. Contains no business
 * logic — only Mongoose queries. All queries are scoped by tenant/user so
 * that callers cannot read or mutate another tenant's or user's data.
 */
export class TransactionRepository {
    /**
     * Persist a new transaction document.
     */
    async create(scope: TenantScope, data: CreateTransactionInput): Promise<TransactionDocument> {
        if (!scope?.tenantId || !scope?.userId) {
            throw new Error("A valid tenantId and userId are required to create a transaction.");
        }
        if (!data) {
            throw new Error("Transaction data is required.");
        }

        try {
            const transaction = new Transaction({
                ...data,
                tenantId: scope.tenantId,
                userId: scope.userId,
            });
            return await transaction.save();
        } catch (error) {
            if (error instanceof Error && error.name === "ValidationError") {
                throw new Error(`Invalid transaction data: ${error.message}`);
            }
            if (error instanceof Error) {
                throw new Error(`Failed to create transaction: ${error.message}`);
            }
            throw error;
        }
    }

    /**
     * Find all transactions belonging to a user within a tenant, most recent first.
     */
    async findAllByUser(scope: TenantScope): Promise<TransactionDocument[]> {
        if (!scope?.tenantId || !scope?.userId) {
            throw new Error("A valid tenantId and userId are required to find transactions.");
        }

        const filter: QueryFilter<ITransaction> = {
            tenantId: scope.tenantId,
            userId: scope.userId,
        };

        try {
            return await Transaction.find(filter).sort({ date: -1 });
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Failed to retrieve transactions: ${error.message}`);
            }
            throw error;
        }
    }

    /**
     * Find a single transaction by id, scoped to the tenant/user.
     */
    async findById(
        scope: TenantScope,
        transactionId: Types.ObjectId | string,
    ): Promise<TransactionDocument | null> {
        if (!scope?.tenantId || !scope?.userId) {
            throw new Error("A valid tenantId and userId are required to find a transaction.");
        }
        if (!transactionId) {
            throw new Error("A valid transactionId is required.");
        }
        if (!Types.ObjectId.isValid(transactionId)) {
            throw new Error("Invalid transactionId format.");
        }

        const filter: QueryFilter<ITransaction> = {
            _id: transactionId,
            tenantId: scope.tenantId,
            userId: scope.userId,
        };

        try {
            return await Transaction.findOne(filter);
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Failed to retrieve transaction: ${error.message}`);
            }
            throw error;
        }
    }

    /**
     * Update a transaction by id, scoped to the tenant/user. Returns the
     * updated document, or `null` if no matching document was found.
     */
    async updateById(
        scope: TenantScope,
        transactionId: Types.ObjectId | string,
        updates: UpdateTransactionInput,
    ): Promise<TransactionDocument | null> {
        if (!scope?.tenantId || !scope?.userId) {
            throw new Error("A valid tenantId and userId are required to update a transaction.");
        }
        if (!transactionId) {
            throw new Error("A valid transactionId is required.");
        }
        if (!Types.ObjectId.isValid(transactionId)) {
            throw new Error("Invalid transactionId format.");
        }
        if (!updates || Object.keys(updates).length === 0) {
            throw new Error("Update data is required.");
        }

        const filter: QueryFilter<ITransaction> = {
            _id: transactionId,
            tenantId: scope.tenantId,
            userId: scope.userId,
        };

        try {
            return await Transaction.findOneAndUpdate(
                filter,
                { $set: updates },
                { new: true, runValidators: true },
            );
        } catch (error) {
            if (error instanceof Error && error.name === "ValidationError") {
                throw new Error(`Invalid transaction data: ${error.message}`);
            }
            if (error instanceof Error) {
                throw new Error(`Failed to update transaction: ${error.message}`);
            }
            throw error;
        }
    }

    /**
     * Delete a single transaction by id, scoped to the tenant/user.
     * Returns `true` if a document was deleted.
     */
    async deleteById(scope: TenantScope, transactionId: Types.ObjectId | string): Promise<boolean> {
        if (!scope?.tenantId || !scope?.userId) {
            throw new Error("A valid tenantId and userId are required to delete a transaction.");
        }
        if (!transactionId) {
            throw new Error("A valid transactionId is required.");
        }
        if (!Types.ObjectId.isValid(transactionId)) {
            throw new Error("Invalid transactionId format.");
        }

        const filter: QueryFilter<ITransaction> = {
            _id: transactionId,
            tenantId: scope.tenantId,
            userId: scope.userId,
        };

        try {
            const result = await Transaction.deleteOne(filter);
            return result.deletedCount === 1;
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Failed to delete transaction: ${error.message}`);
            }
            throw error;
        }
    }

    /**
     * Delete all transactions for a user within a tenant. Returns the number
     * of deleted documents.
     */
    async deleteAllByUser(scope: TenantScope): Promise<number> {
        if (!scope?.tenantId || !scope?.userId) {
            throw new Error("A valid tenantId and userId are required to delete transactions.");
        }

        const filter: QueryFilter<ITransaction> = {
            tenantId: scope.tenantId,
            userId: scope.userId,
        };

        try {
            const result = await Transaction.deleteMany(filter);
            return result.deletedCount ?? 0;
        } catch (error) {
            if (error instanceof Error) {
                throw new Error(`Failed to delete transactions: ${error.message}`);
            }
            throw error;
        }
    }
}

export const transactionRepository = new TransactionRepository();
export default transactionRepository;
