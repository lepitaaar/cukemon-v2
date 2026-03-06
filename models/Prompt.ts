import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPrompt extends Document {
  prompt: string;
  type1: string;
  type2: string;
  imgUrl: string | null;
}

const PromptSchema = new Schema<IPrompt>(
  {
    prompt: { type: String, required: true },
    type1: { type: String, required: true },
    type2: { type: String, required: true },
    imgUrl: { type: String, default: null },
  },
  { timestamps: true },
);

const Prompt: Model<IPrompt> =
  mongoose.models.Prompt || mongoose.model<IPrompt>("Prompt", PromptSchema);

export default Prompt;
