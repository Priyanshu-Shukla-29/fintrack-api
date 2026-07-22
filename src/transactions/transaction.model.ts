import { Schema, model, Types, Model, HydratedDocument } from "mongoose";

/**
 * Supported transaction types.
 */
export type TransactionType = "income" | "expense";

/**
 * Allowed transaction categories. Kept as a closed set for data consistency;
 * extend as new categories are needed.
 */
export const TRANSACTION_CATEGORIES = [
  "salary",
  "groceries",
  "rent",
  "utilities",
  "transport",
  "entertainment",
  "healthcare",
  "insurance",
  "education",
  "shopping",
  "dining",
  "travel",
  "savings",
  "investment",
  "other",
] as const;

export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

/**
 * Plain (POJO) shape of a Transaction, independent of Mongoose Document behavior.
 * Monetary values are stored as INTEGER CENTS (minor units) to avoid floating point
 * rounding errors. e.g. $12.34 => amountCents: 1234
 */
export interface ITransaction {
  /** Tenant/organization this transaction belongs to. Required for multi-tenant isolation. */
  tenantId: Types.ObjectId;
  /** Owning user within the tenant. */
  userId: Types.ObjectId;
  /** Amount in integer minor units (cents). Always >= 0; sign is derived from `type`. */
  amountCents: number;
  /** ISO 4217 currency code, e.g. 'USD'. */
  currency: string;
  type: TransactionType;
  category: TransactionCategory;
  description: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Fields accepted when creating a new transaction. `tenantId` and `userId` are supplied
 * separately by the service layer (derived from the authenticated request context) rather
 * than trusted from client input.
 */
export type CreateTransactionInput = Pick<
  ITransaction,
  "amountCents" | "currency" | "type" | "category"
> &
  Partial<Pick<ITransaction, "description" | "date">>;

/** Fields allowed to be patched on an existing transaction. */
export type UpdateTransactionInput = Partial<
  Pick<ITransaction, "amountCents" | "currency" | "type" | "category" | "description" | "date">
>;

/** Mongoose Document type for a Transaction. */
export type TransactionDocument = HydratedDocument<ITransaction>;

/** Model type placeholder for future statics/methods. */
export type TransactionModel = Model<ITransaction>;

const transactionSchema = new Schema<ITransaction, TransactionModel>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    amountCents: {
      type: Number,
      required: true,
      min: [0, "amountCents must be greater than or equal to 0."],
      validate: {
        validator: Number.isInteger,
        message: "amountCents must be an integer number of minor currency units.",
      },
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      default: "USD",
    },
    type: {
      type: String,
      enum: {
        values: ["income", "expense"],
        message: "type must be either 'income' or 'expense'.",
      },
      required: true,
    },
    category: {
      type: String,
      enum: {
        values: TRANSACTION_CATEGORIES,
        message: "category must be one of the supported transaction categories.",
      },
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "description cannot exceed 500 characters."],
      default: "",
    },
    date: {
      type: Date,
      default: () => new Date(),
    },
  },
  { timestamps: true },
);

// Compound index to support the primary multi-tenant query pattern:
// list transactions for a tenant+user ordered by date.
transactionSchema.index({ tenantId: 1, userId: 1, date: -1 });

export const Transaction = model<ITransaction, TransactionModel>("Transaction", transactionSchema);
export default Transaction;
