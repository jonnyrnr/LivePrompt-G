
import { GoogleGenAI, Type } from "@google/genai";

export const generateMusicalPattern = async (genre: string, mood: string) => {
  try {
    // Re-initialize with latest injected API key from context
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a professional MIDI composer. Generate a short 1-bar MIDI pattern for a ${genre} track with a ${mood} mood. 
      Return ONLY a JSON array of [offset, midiNote] pairs. 
      Offset is 0.0 (start of bar) to 1.0 (end of bar).
      midiNote is 36-84.
      Example: [[0, 60], [0.25, 62]]`,
      config: {
        thinkingConfig: { thinkingBudget: 2000 }, // Enable reasoning for more musical patterns
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            minItems: 2,
            maxItems: 2
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [[0, 60], [0.25, 62], [0.5, 64], [0.75, 67]];
    return JSON.parse(text);
  } catch (error: any) {
    console.error("Gemini Engine Error:", error);
    
    // If we get a "not found" or auth error, prompt for re-link
    if (error?.message?.includes("Requested entity was not found") || error?.message?.includes("API key not valid")) {
      console.warn("API Key Error: Triggering re-selection flow.");
      if (window.aistudio?.openSelectKey) {
        window.aistudio.openSelectKey();
      }
    }
    
    // Safety fallback simple arpeggio
    return [[0, 60], [0.25, 62], [0.5, 64], [0.75, 67]];
  }
};
