import { z } from "zod";
import { postToSarvam } from "./request.ts";
import { LLM_MODEL } from "./sarvam.config.ts";

const chatReplySchema = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1) });

type GenerateInput<T> = { instructions: string; input: string; outputSchema: z.ZodType<T>; temperature: number };

export const llm = {
  /** Asks Sarvam 105B for JSON in a given shape, and throws if the reply doesn't fit it. */
  async generate<T>({ instructions, input, outputSchema, temperature }: GenerateInput<T>): Promise<T> {
    const response = await postToSarvam("/v2/chat/completions", {
      model: LLM_MODEL,
      temperature,
      max_tokens: 4000,
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: input },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "reply", strict: true, schema: z.toJSONSchema(outputSchema) },
      },
    });
    const reply = chatReplySchema.parse(await response.json());
    return outputSchema.parse(JSON.parse(reply.choices[0]!.message.content));
  },
};
