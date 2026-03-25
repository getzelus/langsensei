import { pipeline, env } from "@huggingface/transformers";

// Disable local models, since we are downloading from Hugging Face Hub
env.allowLocalModels = false;
env.useBrowserCache = true;

class PipelineSingleton {
    static task: any = "text-generation";
    // Qwen 2.5 0.5B: Literally half the size of TinyLlama (0.5 billion parameters vs 1.1B)
    // Incredibly fast, highly distilled, and natively optimized for Asian languages (Japanese/Chinese).
    static model = "onnx-community/Qwen2.5-0.5B-Instruct"; 
    static instance: any = null;

    static async getInstance(progress_callback?: any) {
        if (this.instance === null) {
            this.instance = await pipeline(this.task, this.model, {
                progress_callback,
                device: 'webgpu', // Explicitly request WebGPU acceleration
                dtype: 'q4', // Quantize for faster load/less RAM
            });
        }
        return this.instance;
    }
}

// Listen for messages from the main thread
self.addEventListener("message", async (event) => {
    const { type, messages } = event.data;

    if (type === "init") {
        // Start loading the model
        self.postMessage({ status: "loading", message: "Starting model download..." });

        try {
            await PipelineSingleton.getInstance((x: any) => {
                // Report progress back
                self.postMessage({ status: "progress", data: x });
            });
            self.postMessage({ status: "ready" });
        } catch (err: any) {
            self.postMessage({ status: "error", error: err.message });
        }
    } else if (type === "generate") {
        // Ensure model is loaded
        self.postMessage({ status: "generating" });

        try {
            const generator = await PipelineSingleton.getInstance();

            // We pass the full conversation history. Transformers.js handles apply_chat_template if available for the model.
            // But we can also format it manually if needed. Some models require apply_chat_template.
            const output = await generator(messages, {
                max_new_tokens: 150,
                temperature: 0.7,
                do_sample: true,
            });

            // The output is an array of generated text, or messages if chat template is used.
            // Let's extract the newly generated text.
            let reply = "";
            if (Array.isArray(output) && output.length > 0) {
                if (output[0].generated_text) {
                    if (Array.isArray(output[0].generated_text)) {
                        // It returned array of messages
                        reply = output[0].generated_text.pop().content;
                    } else {
                        reply = output[0].generated_text;
                    }
                }
            }

            self.postMessage({ status: "complete", output: reply });
        } catch (err: any) {
            self.postMessage({ status: "error", error: err.message });
        }
    }
});
