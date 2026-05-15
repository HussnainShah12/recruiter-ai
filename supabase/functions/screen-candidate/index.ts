import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ScreenRequest {
  resumeText: string;
  jobTitle: string;
  jobDescription: string;
  requiredSkills: string[];
  experienceRequired?: string;
}

interface ScreeningResult {
  score: number;
  match_level: "strong" | "good" | "average" | "weak";
  matching_skills: string[];
  missing_skills: string[];
  strengths: string;
  weaknesses: string;
  ai_reason: string;
  final_recommendation: "Strong Hire" | "Hire" | "Maybe" | "No Hire";
  interview_questions: string[];
}

const SYSTEM = "You are an expert technical recruiter and ATS system. Analyze a candidate's resume against a job description and return a strict JSON evaluation. Be fair, evidence-based, and concise.";

const schema = {
  type: "object",
  properties: {
    score: { type: "integer", minimum: 0, maximum: 100 },
    match_level: { type: "string", enum: ["strong", "good", "average", "weak"] },
    matching_skills: { type: "array", items: { type: "string" } },
    missing_skills: { type: "array", items: { type: "string" } },
    strengths: { type: "string" },
    weaknesses: { type: "string" },
    ai_reason: { type: "string" },
    final_recommendation: { type: "string", enum: ["Strong Hire", "Hire", "Maybe", "No Hire"] },
    interview_questions: { type: "array", items: { type: "string" } },
  },
  required: ["score", "match_level", "matching_skills", "missing_skills", "strengths", "weaknesses", "ai_reason", "final_recommendation", "interview_questions"],
  additionalProperties: false,
};

function buildPrompt(body: ScreenRequest) {
  return `JOB TITLE: ${body.jobTitle}
EXPERIENCE REQUIRED: ${body.experienceRequired ?? "n/a"}
REQUIRED SKILLS: ${(body.requiredSkills ?? []).join(", ") || "n/a"}

JOB DESCRIPTION:
${body.jobDescription || "n/a"}

CANDIDATE RESUME:
${body.resumeText.slice(0, 12000)}

Score this candidate against the job. Return only a JSON object matching this schema:
${JSON.stringify(schema)}`;
}

function safeJsonParse(text: string): ScreeningResult {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const jsonStart = cleaned.indexOf("{");
  const jsonEnd = cleaned.lastIndexOf("}");
  if (jsonStart === -1 || jsonEnd === -1) throw new Error("AI response did not include JSON");
  return normalizeResult(JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)));
}

function normalizeResult(value: Partial<ScreeningResult>): ScreeningResult {
  const score = Math.max(0, Math.min(100, Math.round(Number(value.score ?? 0))));
  const matchLevel = score >= 80 ? "strong" : score >= 65 ? "good" : score >= 45 ? "average" : "weak";
  const recommendation = score >= 85 ? "Strong Hire" : score >= 70 ? "Hire" : score >= 50 ? "Maybe" : "No Hire";

  return {
    score,
    match_level: value.match_level ?? matchLevel,
    matching_skills: Array.isArray(value.matching_skills) ? value.matching_skills.map(String) : [],
    missing_skills: Array.isArray(value.missing_skills) ? value.missing_skills.map(String) : [],
    strengths: String(value.strengths ?? "The candidate shows relevant experience for parts of the role."),
    weaknesses: String(value.weaknesses ?? "Some requirements need deeper verification during screening."),
    ai_reason: String(value.ai_reason ?? "The evaluation is based on resume alignment with the job title, description, and required skills."),
    final_recommendation: value.final_recommendation ?? recommendation,
    interview_questions: Array.isArray(value.interview_questions) && value.interview_questions.length
      ? value.interview_questions.map(String).slice(0, 5)
      : [
        "Which recent project best matches this role, and what was your direct contribution?",
        "How have you used the required skills in production work?",
        "What tradeoffs did you make in a technically challenging project?",
        "Where would you need the most onboarding support for this position?",
        "How do you measure success in a role like this?",
      ],
  };
}

async function screenWithOpenAI(body: ScreenRequest, apiKey: string): Promise<ScreeningResult> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: buildPrompt(body) },
      ],
    }),
  });

  if (!response.ok) throw new Error(`OpenAI request failed: ${response.status} ${await response.text()}`);
  const data = await response.json();
  return safeJsonParse(data.choices?.[0]?.message?.content ?? "");
}

async function screenWithGemini(body: ScreenRequest, apiKey: string): Promise<ScreeningResult> {
  const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-1.5-flash";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `${SYSTEM}\n\n${buildPrompt(body)}` }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    }),
  });

  if (!response.ok) throw new Error(`Gemini request failed: ${response.status} ${await response.text()}`);
  const data = await response.json();
  return safeJsonParse(data.candidates?.[0]?.content?.parts?.[0]?.text ?? "");
}

function screenLocally(body: ScreenRequest): ScreeningResult {
  const resume = body.resumeText.toLowerCase();
  const skills = (body.requiredSkills ?? []).map((skill) => skill.trim()).filter(Boolean);
  const matching = skills.filter((skill) => resume.includes(skill.toLowerCase()));
  const missing = skills.filter((skill) => !resume.includes(skill.toLowerCase()));
  const skillScore = skills.length ? Math.round((matching.length / skills.length) * 75) : 45;
  const titleTerms = body.jobTitle.toLowerCase().split(/\W+/).filter((term) => term.length > 3);
  const titleScore = titleTerms.some((term) => resume.includes(term)) ? 15 : 0;
  const descriptionTerms = (body.jobDescription ?? "").toLowerCase().split(/\W+/).filter((term) => term.length > 4).slice(0, 80);
  const descriptionHits = descriptionTerms.filter((term) => resume.includes(term)).length;
  const descriptionScore = descriptionTerms.length ? Math.min(10, Math.round((descriptionHits / descriptionTerms.length) * 10)) : 0;
  const score = Math.max(20, Math.min(100, skillScore + titleScore + descriptionScore));

  return normalizeResult({
    score,
    matching_skills: matching,
    missing_skills: missing,
    strengths: matching.length
      ? `The resume directly mentions ${matching.slice(0, 5).join(", ")}, which aligns with the role requirements.`
      : "The resume has some general alignment, but direct required-skill matches are limited.",
    weaknesses: missing.length
      ? `The resume does not clearly show ${missing.slice(0, 5).join(", ")}. These gaps should be validated in screening.`
      : "No major required-skill gaps were detected from the provided resume text.",
    ai_reason: "This evaluation was generated from local resume and job matching logic using required skills, job-title terms, and description overlap.",
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = (await req.json()) as ScreenRequest;
    if (!body.resumeText || !body.jobTitle) {
      return new Response(JSON.stringify({ error: "Missing resumeText or jobTitle" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const openAIKey = Deno.env.get("OPENAI_API_KEY");
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    const result = openAIKey
      ? await screenWithOpenAI(body, openAIKey)
      : geminiKey
        ? await screenWithGemini(body, geminiKey)
        : screenLocally(body);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("screen-candidate error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
