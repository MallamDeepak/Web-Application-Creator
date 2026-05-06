import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sessionsRouter from "./sessions";
import uploadRouter from "./upload";
import reportsRouter from "./reports";
import findingsRouter from "./findings";
import wsRouter from "./ws";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sessionsRouter);
router.use(uploadRouter);
router.use(reportsRouter);
router.use(findingsRouter);
router.use(wsRouter);

export default router;
