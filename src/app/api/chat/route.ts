import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const { messages } = await req.json();

        // Configuration for local LM Studio / OpenAI / OpenRouter
        // By default, it hits a local inference server on port 1234
        const API_URL = process.env.AI_API_URL || "http://127.0.0.1:1234/v1/chat/completions";
        const API_KEY = process.env.AI_API_KEY || "not-needed-for-local";
        const MODEL = process.env.AI_MODEL || "local-model";

        // Prepend a system prompt to the messages
        const systemPrompt = {
            role: "system",
            content: "You are a helpful Japanese language teacher. Briefly explain the meaning, reading, and grammar of the Japanese words or phrases the user asks about."
        };

        const payload = {
            model: MODEL,
            messages: [systemPrompt, ...messages],
            temperature: 0.7,
        };

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${API_KEY}`
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error("AI API Error:", errText);
            return NextResponse.json(
                { reply: `API Error (${response.status}): Could not get a response from the AI. Make sure your local server is running at ${API_URL}` },
                { status: 500 }
            );
        }

        const data = await response.json();
        return NextResponse.json({ reply: data.choices[0].message.content });
    } catch (error: any) {
        console.error("Chat API error:", error);

        // Provide a clearer error message if it's a connection refused error
        if (error.cause && error.cause.code === 'ECONNREFUSED') {
            return NextResponse.json(
                { reply: "Connection Refused: I cannot reach your local AI server (localhost:1234). Please ensure LM Studio or Ollama is running and the local server is started." },
                { status: 503 }
            );
        }

        return NextResponse.json(
            { reply: `Error: Could not connect to the AI. (${error.message || "Unknown error"})` },
            { status: 500 }
        );
    }
}
