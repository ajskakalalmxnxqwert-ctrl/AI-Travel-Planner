import { Router, type IRouter } from "express";
import healthRouter from "./health";
import packingRouter from "./packing/index";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/packing", packingRouter);

export default router;
