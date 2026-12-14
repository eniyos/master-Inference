import type * as React from "react";
import { HARDWARE_SECTIONS } from "./hardware";
import { INFERENCE_SECTIONS } from "./inference";
import { MODELS_SECTIONS } from "./models";
import { MODALITIES_SECTIONS } from "./modalities";
import { PREREQUISITES_SECTIONS } from "./prerequisites";
import { PRODUCTION_SECTIONS } from "./production";
import { SOFTWARE_SECTIONS } from "./software";
import { TECHNIQUES_SECTIONS } from "./techniques";

export const CHAPTER_SECTIONS: Record<
  string,
  Record<string, () => React.ReactNode>
> = {
  inference: INFERENCE_SECTIONS,
  prerequisites: PREREQUISITES_SECTIONS,
  models: MODELS_SECTIONS,
  hardware: HARDWARE_SECTIONS,
  software: SOFTWARE_SECTIONS,
  techniques: TECHNIQUES_SECTIONS,
  modalities: MODALITIES_SECTIONS,
  production: PRODUCTION_SECTIONS,
};
