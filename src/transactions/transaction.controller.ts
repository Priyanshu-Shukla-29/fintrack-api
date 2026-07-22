import { Request, Response } from "express";
import { asyncHandler } from "../common/asyncHandler";
import { UnauthenticatedError, ValidationError } from "../common/errors";
import { logger } from "../common/logger";
import { transactionService } from "./transaction.service";
import { CreateTransactionInput, UpdateTransactionInput } from "./transaction.model";

/**
 * Extracts the authenticated tenant/user scope from the request. Throws
 * {@link UnauthenticatedError} if the request has no authenticated user,
 * which authentication middleware should always populate before this
 * controller runs.
 */
function requireScope(req: Request): { tenantId: string; userId: string } {
  const user = req.user;
  if (!user) {
    throw new UnauthenticatedError();
  }
  return { tenantId: user.tenantId, userId: user.id };
}

/**
 * Validates and narrows the request body for transaction creation.
 * @throws {ValidationError} if required fields are missing or malformed.
 */
function parseCreateInput(body: unknown): CreateTransactionInput {
  if (typeof body !== "object" || body === null) {
    throw new ValidationError("Request body must be a JSON object.");
  }
  const b = body as Record<string, unknown>;
  const { amountCents, currency, type, category, description, date } = b;

  if (typeof amountCents !== "number") {
    throw new ValidationError("amountCents is required and must be a number.", {
      amountCents: "required, number",
    });
  }
  if (typeof type !== "string" || (type !== "income" && type !== "expense")) {
    throw new ValidationError("type is required and must be 'income' or 'expense'.", {
      type: "required, 'income' | 'expense'",
    });
  }
  if (typeof category !== "string" || category.trim().length === 0) {
    throw new ValidationError("category is required and must be a non-empty string.", {
      category: "required, string",
    });
  }

  const input: CreateTransactionInput = {
    amountCents,
    currency: typeof currency === "string" ? currency : "USD",
    type,
    category: category as CreateTransactionInput["category"],
  };
  if (typeof description === "string") input.description = description;
  if (typeof date === "string" || date instanceof Date) input.date = new Date(date);

  return input;
}

/**
 * Validates and narrows the request body for a transaction update (partial).
 * @throws {ValidationError} if any provided field is malformed.
 */
function parseUpdateInput(body: unknown): UpdateTransactionInput {
  if (typeof body !== "object" || body === null) {
    throw new ValidationError("Request body must be a JSON object.");
  }
  const b = body as Record<string, unknown>;
  const updates: UpdateTransactionInput = {};

  if (b["amountCents"] !== undefined) {
    if (typeof b["amountCents"] !== "number") {
      throw new ValidationError("amountCents must be a number.", { amountCents: "number" });
    }
    updates.amountCents = b["amountCents"];
  }
  if (b["currency"] !== undefined) {
    if (typeof b["currency"] !== "string") {
      throw new ValidationError("currency must be a string.", { currency: "string" });
    }
    updates.currency = b["currency"];
  }
  if (b["type"] !== undefined) {
    if (b["type"] !== "income" && b["type"] !== "expense") {
      throw new ValidationError("type must be 'income' or 'expense'.", {
        type: "'income' | 'expense'",
      });
    }
    updates.type = b["type"];
  }
  if (b["category"] !== undefined) {
    if (typeof b["category"] !== "string") {
      throw new ValidationError("category must be a string.", { category: "string" });
    }
    updates.category = b["category"] as NonNullable<UpdateTransactionInput["category"]>;
  }
  if (b["description"] !== undefined) {
    if (typeof b["description"] !== "string") {
      throw new ValidationError("description must be a string.", { description: "string" });
    }
    updates.description = b["description"];
  }
  if (b["date"] !== undefined) {
    updates.date = new Date(b["date"] as string);
  }

  return updates;
}

/**
 * Extracts and validates the `:id` route param as a plain string.
 * @throws {ValidationError} if the param is missing or not a single string.
 */
function requireIdParam(req: Request): string {
  const { id } = req.params;
  if (!id || typeof id !== "string") {
    throw new ValidationError("Transaction id is required.");
  }
  return id;
}

/**
 * HTTP layer for the Transaction resource. Each handler:
 *  1. Authenticates/authorizes via the request's tenant/user scope.
 *  2. Validates and parses input.
 *  3. Delegates to {@link transactionService}.
 *  4. Maps the result to an HTTP response.
 * All handlers are wrapped in {@link asyncHandler} so thrown/rejected errors
 * are forwarded to the centralized error-handling middleware.
 */
export const TransactionController = {
  /** POST /transactions */
  create: asyncHandler(async (req: Request, res: Response) => {
    const scope = requireScope(req);
    const input = parseCreateInput(req.body);
    const transaction = await transactionService.createTransaction(scope, input);
    logger.info("POST /transactions", { userId: scope.userId });
    res.status(201).json({ data: transaction });
  }),

  /** GET /transactions */
  list: asyncHandler(async (req: Request, res: Response) => {
    const scope = requireScope(req);
    const transactions = await transactionService.getTransactionsByUser(scope);
    res.status(200).json({ data: transactions });
  }),

  /** GET /transactions/:id */
  getById: asyncHandler(async (req: Request, res: Response) => {
    const scope = requireScope(req);
    const id = requireIdParam(req);
    const transaction = await transactionService.getTransactionById(scope, id);
    res.status(200).json({ data: transaction });
  }),

  /** PATCH /transactions/:id */
  update: asyncHandler(async (req: Request, res: Response) => {
    const scope = requireScope(req);
    const id = requireIdParam(req);
    const updates = parseUpdateInput(req.body);
    const transaction = await transactionService.updateTransaction(scope, id, updates);
    logger.info("PATCH /transactions/:id", { userId: scope.userId, transactionId: id });
    res.status(200).json({ data: transaction });
  }),

  /** DELETE /transactions/:id */
  remove: asyncHandler(async (req: Request, res: Response) => {
    const scope = requireScope(req);
    const id = requireIdParam(req);
    await transactionService.deleteTransaction(scope, id);
    logger.info("DELETE /transactions/:id", { userId: scope.userId, transactionId: id });
    res.status(204).send();
  }),

  /** DELETE /transactions */
  removeAll: asyncHandler(async (req: Request, res: Response) => {
    const scope = requireScope(req);
    const count = await transactionService.deleteAllTransactions(scope);
    logger.info("DELETE /transactions", { userId: scope.userId, count });
    res.status(200).json({ data: { deletedCount: count } });
  }),
};

export default TransactionController;
