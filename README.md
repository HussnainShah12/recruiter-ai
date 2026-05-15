# Recruit.ai

Recruit.ai is an AI-powered recruiting dashboard for posting jobs, managing candidates, screening resumes, ranking matches, and scheduling interviews.

## Local development

```sh
npm install
npm run dev
```

## AI screening

The Supabase edge function `screen-candidate` supports direct provider keys:

- `OPENAI_API_KEY`
- `GEMINI_API_KEY`

Set one of those as a Supabase function secret before deploying the function. If neither key is configured, the function falls back to a local skills-based scoring routine so the app can keep running in development.
