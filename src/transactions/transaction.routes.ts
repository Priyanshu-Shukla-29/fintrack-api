import { Router } from "express";
import { TransactionController } from "./transaction.controller";

/**
 * Express router for the `/transactions` resource. Mount this under an
 * authenticated router (i.e. after auth middleware has populated `req.user`).
 */
export const transactionRouter = Router();

transactionRouter.post("/", TransactionController.create);
transactionRouter.get("/", TransactionController.list);
transactionRouter.delete("/", TransactionController.removeAll);
transactionRouter.get("/:id", TransactionController.getById);
transactionRouter.patch("/:id", TransactionController.update);
transactionRouter.delete("/:id", TransactionController.remove);

export default transactionRouter;
