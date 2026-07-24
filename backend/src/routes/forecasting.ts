import { Router, Request, Response, NextFunction } from "express";
import { aiServiceClient } from "../utils/aiServiceClient";

const router = Router();

router.post(
  "/predict",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Forward to AI-Service: POST /predict-demand
      const result = await aiServiceClient("/predict-demand", {
        method: "POST",
        body: req.body,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
