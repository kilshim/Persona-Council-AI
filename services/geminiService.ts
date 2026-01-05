import { GoogleGenAI, Type } from "@google/genai";
import { Message, Persona, InsightReport } from '../types';

const getClient = () => {
  // Check localStorage first
  const storedKey = typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') : null;
  
  // Check process.env safely to avoid "process is not defined" error in some browser environments
  let envApiKey = '';
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env) {
      // @ts-ignore
      envApiKey = process.env.API_KEY;
    }
  } catch (e) {
    // Ignore error if process is not defined
  }

  const apiKey = storedKey || envApiKey;

  if (!apiKey) {
    // If we're in a browser environment, we can throw a more helpful error or let the caller handle it.
    // For now, throwing will cause the generate functions to catch it.
    throw new Error("API Key is missing. Please add it in Settings.");
  }
  return new GoogleGenAI({ apiKey });
};

export const generatePersonaResponse = async (
  persona: Persona,
  chatHistory: Message[],
  context?: string
): Promise<string> => {
  
  try {
    const client = getClient();
    
    // Construct a prompt that includes the chat history
    const historyText = chatHistory.map(m => `${m.role === 'user' ? '사용자' : m.senderId || '모델'}: ${m.content}`).join('\n');
    
    let prompt = `${historyText}\n\n(다음 페르소나로서 한국어로 답변하십시오: ${persona.name})`;
    if (context) {
      prompt += `\n\n다른 에이전트들의 맥락:\n${context}`;
    }

    const response = await client.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: persona.systemInstruction,
        temperature: 0.7,
      }
    });
    return response.text || "지금은 코멘트할 내용이 없습니다.";
  } catch (error: any) {
    console.error(`Error fetching response for ${persona.name}:`, error);
    if (error.message.includes("API Key is missing")) {
        return "⚠️ API 키가 설정되지 않았습니다. 설정 메뉴에서 키를 등록해주세요.";
    }
    return "분석 중 오류가 발생했습니다.";
  }
};

export const generateInsightReport = async (chatHistory: Message[]): Promise<InsightReport> => {
  try {
    const client = getClient();
    const historyText = chatHistory.map(m => `${m.role === 'user' ? '사용자' : m.senderId || '모델'}: ${m.content}`).join('\n');
    
    const prompt = `다음 다자간 대화 내용을 분석하십시오:\n\n${historyText}\n\n다음 내용을 포함하는 구조화된 JSON 리포트를 한국어로 작성해 주십시오: 요약, 실행 가능한 항목, 전반적인 합의점.`;

    const response = await client.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "토론에 대한 간결한 경영 요약 (한국어)" },
            actionItems: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "조언에 기반한 구체적인 실행 항목 리스트 (한국어)"
            },
            consensus: { type: Type.STRING, description: "전반적인 합의 수준 또는 주요 갈등 지점 설명 (한국어)" }
          },
          required: ["summary", "actionItems", "consensus"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response text");
    return JSON.parse(text) as InsightReport;

  } catch (error: any) {
    console.error("Error generating insight report:", error);
    if (error.message.includes("API Key is missing")) {
        return {
            summary: "API 키가 누락되었습니다. 설정에서 API 키를 입력해주세요.",
            actionItems: [],
            consensus: "오류 발생"
        };
    }
    return {
      summary: "리포트를 생성하지 못했습니다.",
      actionItems: [],
      consensus: "해당 없음"
    };
  }
};