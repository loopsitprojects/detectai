export interface VideoAnalysisResult {
  isAi: boolean;
  confidence: number;
  reasoning: string;
}

const PROMPT = `Analyze this video content. 
1. Determine if this video is AI-generated (synthetic) or captured by a real camera (organic).
2. Provide a detailed but concise forensic explanation (analysis) of your reasoning. If AI, mention specific artifacts (warping, flickering, impossible physics). If Real, mention natural lighting, complex fluid dynamics, or sensor noise.

Provide your response in JSON format:
{
  "isAi": boolean,
  "confidence": number (0 to 100),
  "reasoning": "the forensic analysis report text"
}`;

export async function analyzeVideo(base64: string, mimeType: string): Promise<VideoAnalysisResult> {
  const isBrowser = typeof window !== 'undefined';

  if (isBrowser) {
    // In the browser, upload the video first, then call the backend analyze endpoint to keep the API key secure.
    try {
      const res = await fetch(`data:${mimeType};base64,${base64}`);
      const blob = await res.blob();
      const file = new File([blob], "video.mp4", { type: mimeType });

      const formData = new FormData();
      formData.append("video", file);

      // Determine correct API base
      const apiBase = import.meta.env.PROD ? '/detectai/api' : '/api';
      
      const uploadResponse = await fetch(`${apiBase}/upload`, {
        method: "POST",
        body: formData,
      });
      
      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.statusText}`);
      }
      
      const uploadResult = await uploadResponse.json();
      const videoUrl = uploadResult.url;

      const analyzeResponse = await fetch(`${apiBase}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl }),
      });

      if (!analyzeResponse.ok) {
        throw new Error(`Analysis failed: ${analyzeResponse.statusText}`);
      }

      return await analyzeResponse.json();
    } catch (err) {
      console.error("Browser analysis error:", err);
      throw err;
    }
  } else {
    // In Node.js, call the Gemini API directly using the backend API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
      throw new Error("GEMINI_API_KEY is not configured in the backend environment.");
    }

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: PROMPT },
                { inlineData: { mimeType: mimeType, data: base64 } }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      return JSON.parse(text) as VideoAnalysisResult;
    } catch (err) {
      console.error("Server analysis error:", err);
      throw err;
    }
  }
}
