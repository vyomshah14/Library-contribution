import { GoogleGenAI, Type } from "@google/genai";
import { Book, UserProfile, ReadingOptionResult } from "../types";

const generateId = () => Math.random().toString(36).substr(2, 9);

const getAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment variables.");
  }
  return new GoogleGenAI({ apiKey });
}

export const getBookRecommendations = async (user: UserProfile): Promise<Book[]> => {
  const ai = getAI();

  const prompt = `
    You are 'The Libraraiyan', a world-class book critic and intellectual guide.
    
    User Profile:
    - Name: ${user.name}
    - Personality Traits: ${user.personality}
    - Specific Interests/Topics: ${user.interests}

    Task: Based on this profile, curate a list of exactly 5 distinct, REAL, and ACCURATE book recommendations.
    
    Strict Guidelines:
    1. **ACCURACY IS PARAMOUNT**: Ensure the Book Title and Author are 100% correct and the book exists in the real world. Do not halllucinate titles.
    2. **Relevance**: The books must be strictly tailored to the user's personality and interests.
    3. **Tone**: The selection should be inspirational and intellectually engaging.
    
    For each book provide:
    1. Title (Exact official title)
    2. Author (Correct full name)
    3. A concise but intriguing summary (max 2 sentences).
    4. Difficulty level (choose strictly from: "Light", "Moderate", "Complex", "Challenging").
    5. A personalized reason why this specific user would love it (start with "Because you...").
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              author: { type: Type.STRING },
              summary: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
            required: ["title", "author", "summary", "difficulty", "reason"]
          },
        },
      },
    });

    const rawData = JSON.parse(response.text || "[]");
    
    // Map to internal Book type and add IDs
    const books: Book[] = rawData.map((item: any) => ({
      id: generateId(),
      title: item.title,
      author: item.author,
      summary: item.summary,
      difficulty: item.difficulty,
      reason: item.reason,
    }));

    return books;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to consult the digital archives. Please try again.");
  }
};

export const generateCoverImage = async (title: string, author: string): Promise<string | null> => {
  try {
    const ai = getAI();
    // Using gemini-3-pro-image-preview for higher quality ("more attractive")
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ 
          text: `Generate a photorealistic, high-quality book cover for "${title}" by ${author}".
          
          Visual Style:
          - Create a stunning, visually rich design that captures the essence of the book.
          - Use cinematic lighting, deep textures, and an award-winning aesthetic.
          - Ensure the cover looks like a real, physical book (front view).
          - The Title and Author name must be prominent, legible, and typographically elegant.
          - Colors should be vibrant and sophisticated.
          
          Goal: Make it the most attractive, "must-read" version of this book's cover possible while retaining its original identity.` 
        }],
      },
      config: {
        imageConfig: {
            aspectRatio: "3:4",
            imageSize: "1K" 
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData && part.inlineData.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    return null;
  }
};

export const findOnlineReadingOptions = async (bookTitle: string, author: string): Promise<ReadingOptionResult> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Find a place to read the book "${bookTitle}" by ${author}" online. Look for legal previews, public domain versions (like Project Gutenberg), or official ebook store links (Kindle, Google Books).`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    return {
      text: response.text || "No specific information found.",
      chunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  } catch (error) {
    console.error("Online Search Error:", error);
    throw new Error("Could not find online resources.");
  }
};

export const findNearbyLibraries = async (bookTitle: string, lat: number, lng: number): Promise<ReadingOptionResult> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Find public libraries near me that might have the book "${bookTitle}". Provide their names and addresses.`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: lat,
              longitude: lng
            }
          }
        }
      },
    });

    return {
      text: response.text || "No libraries found nearby.",
      chunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  } catch (error) {
    console.error("Map Search Error:", error);
    throw new Error("Could not locate libraries.");
  }
};