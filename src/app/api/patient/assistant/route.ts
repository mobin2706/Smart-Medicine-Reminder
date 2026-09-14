import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { buildPatientContext } from "@/lib/ai-context-builder";
import { buildPromptWithContext } from "@/lib/ai-system-prompt";

/**
 * Simple in-memory rate limiter.
 * Tracks requests per user per minute window.
 */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS_PER_MINUTE = 20;

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + 60_000 });
    return true;
  }

  if (entry.count >= MAX_REQUESTS_PER_MINUTE) {
    return false;
  }

  entry.count++;
  return true;
}

/**
 * POST /api/patient/assistant
 *
 * AI medication assistant endpoint.
 * - Authenticated PATIENT only
 * - Retrieves patient's own data as context
 * - Calls Gemini API with safety system prompt
 * - Returns AI response
 */
export async function POST(request: Request) {
  try {
    // ── Auth ──
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    if (session.user.role !== "PATIENT") {
      return NextResponse.json(
        { success: false, error: "Only patients can use the assistant" },
        { status: 403 }
      );
    }

    // ── Rate Limit ──
    if (!checkRateLimit(session.user.id)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "You're sending messages too quickly. Please wait a moment and try again.",
        },
        { status: 429 }
      );
    }

    // ── Input Validation ──
    let body: { message?: string; history?: Array<{ role: string; content: string }> };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request body" },
        { status: 400 }
      );
    }

    const message = body.message?.trim();

    if (!message) {
      return NextResponse.json(
        { success: false, error: "Message cannot be empty" },
        { status: 400 }
      );
    }

    if (message.length > 1000) {
      return NextResponse.json(
        {
          success: false,
          error: "Message is too long. Please keep it under 1000 characters.",
        },
        { status: 400 }
      );
    }

    // ── Check API Key ──
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        success: true,
        data: {
          response:
            "The AI assistant is not configured yet. Please ask your administrator to set up the GEMINI_API_KEY environment variable. In the meantime, you can use the sidebar to navigate to your medicines, schedule, and progress pages.",
        },
      });
    }

    // ── Build Context ──
    const context = await buildPatientContext(session.user.id);

    // ── Build Prompt ──
    const fullPrompt = buildPromptWithContext(message, context);

    // ── Build conversation history for multi-turn ──
    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

    // Add conversation history if provided (last 10 messages max)
    if (body.history && Array.isArray(body.history)) {
      const recentHistory = body.history.slice(-10);
      for (const msg of recentHistory) {
        if (msg.role && msg.content) {
          contents.push({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.content }],
          });
        }
      }
    }

    // Add current message with context
    contents.push({
      role: "user",
      parts: [{ text: fullPrompt }],
    });

    // ── Call Gemini API ──
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const geminiResponse = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.3,
          topP: 0.8,
          maxOutputTokens: 800,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
        ],
      }),
      signal: AbortSignal.timeout(15_000), // 15s timeout
    });

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text().catch(() => "Unknown error");
      console.error("Gemini API error:", geminiResponse.status, errorText);

      if (geminiResponse.status === 429) {
        return NextResponse.json({
          success: true,
          data: {
            response:
              "The assistant is currently busy. Please try again in a few moments.",
          },
        });
      }

      return NextResponse.json({
        success: true,
        data: {
          response:
            "I'm having trouble connecting right now. Please try again in a moment. You can also check your schedule directly from the sidebar.",
        },
      });
    }

    const geminiData = await geminiResponse.json();

    // Extract text from Gemini response
    const responseText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "I wasn't able to generate a response. Please try rephrasing your question.";

    return NextResponse.json({
      success: true,
      data: { response: responseText },
    });
  } catch (error) {
    console.error("POST /api/patient/assistant error:", error);

    // Handle timeout specifically
    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json({
        success: true,
        data: {
          response:
            "The assistant took too long to respond. Please try a shorter question.",
        },
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
