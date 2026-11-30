import { createContext, useContext } from "react";

/** Height (px) left for the stage (array / rows / grid …) after the loop tracker and variables. 0 = unknown. */
export const StageSpace = createContext<number>(0);
export const useStageHeight = () => useContext(StageSpace);
