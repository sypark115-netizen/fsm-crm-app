import type { Channel, Variant } from "@prisma/client";
import {
  PsychTriggerSchema,
  ReviewStatusSchema,
  StringArraySchema,
  TriggerArraySchema,
  WarningArraySchema,
  parseJsonColumn,
  parseLayout,
  type LayoutConfig,
  type PsychTrigger,
  type ReadabilityWarning,
  type ReviewStatus,
} from "./schemas";

export interface ChannelDTO {
  id: string;
  name: string;
  targetAudience: string;
  visionStatement: string;
  toneAndManner: string;
  forbiddenRules: string[];
  defaultTriggers: PsychTrigger[];
}

export interface VariantDTO {
  id: string;
  projectId: string;
  thumbnailText: string;
  videoTitle: string;
  visualPrompt: string;
  layoutConfig: LayoutConfig;
  imageUrl: string;
  psychTrigger: PsychTrigger;
  psychRationale: string;
  readabilityWarnings: ReadabilityWarning[];
  reviewStatus: ReviewStatus;
}

export function serializeChannel(c: Channel): ChannelDTO {
  return {
    id: c.id,
    name: c.name,
    targetAudience: c.targetAudience,
    visionStatement: c.visionStatement,
    toneAndManner: c.toneAndManner,
    forbiddenRules: parseJsonColumn(c.forbiddenRules, StringArraySchema, []),
    defaultTriggers: parseJsonColumn(c.defaultTriggers, TriggerArraySchema, []),
  };
}

export function serializeVariant(v: Variant): VariantDTO {
  return {
    id: v.id,
    projectId: v.projectId,
    thumbnailText: v.thumbnailText,
    videoTitle: v.videoTitle,
    visualPrompt: v.visualPrompt,
    layoutConfig: parseLayout(v.layoutConfig),
    imageUrl: v.imageUrl,
    psychTrigger: PsychTriggerSchema.catch("curiosity").parse(v.psychTrigger),
    psychRationale: v.psychRationale,
    readabilityWarnings: parseJsonColumn(v.readabilityWarnings, WarningArraySchema, []),
    reviewStatus: ReviewStatusSchema.catch("pending").parse(v.reviewStatus),
  };
}
