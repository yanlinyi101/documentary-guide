
import { GoogleGenAI, Type } from "@google/genai";
import { ProjectItem, FactCheckResult, TravelPlan } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getProjectProposals = async (destination: string, product: string): Promise<ProjectItem[]> => {
  const prompt = `调研目的地 "${destination}"，并推荐 9 个具有高度文化意义、当地特色或娱乐性质的优质旅游项目。
  此外，再额外推荐 1 个与产品 "${product}" 在 "${destination}" 的产地溯源、制造工艺或品牌历史相关的深度旅游项目。
  请确保总共返回 10 个项目。
  请使用中文回答。格式为 JSON 数组，包含 id, title, description, 和 type ('culture' 或 'product')。`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            type: { type: Type.STRING }
          },
          required: ['id', 'title', 'description', 'type']
        }
      }
    }
  });

  return JSON.parse(response.text);
};

export const factCheckItems = async (items: ProjectItem[]): Promise<{ result: FactCheckResult }> => {
  const itemsList = items.map(i => i.title).join(', ');
  const prompt = `作为一名专业的旅行调研员，针对以下在对应地点的活动进行深度事实校验：${itemsList}。
  
  请核实以下内容：
  1. 景点的真实性与当前开放状态（是否永久停业或正在修缮）。
  2. 季节性限制或特殊的入场要求（如需预约）。
  3. 针对内容创作（拍摄）的潜在限制或风险。
  
  请使用 Markdown 格式提供一份排版精美、结构清晰的核实报告，包含清晰的标题、列表和加粗重点。最后必须包含风险提示引导用户自行做最终确认。使用中文。`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || '参考来源',
    uri: chunk.web?.uri || ''
  })) || [];

  return {
    result: {
      status: 'verified',
      details: response.text,
      sources
    }
  };
};

export const generateTravelPlan = async (destination: string, selectedItems: ProjectItem[]): Promise<TravelPlan & { sources?: any[] }> => {
  const itemsText = selectedItems.map(i => i.title).join(', ');
  const prompt = `基于联网搜索结果，为在 "${destination}" 进行的纪录片拍摄创建一个为期 2 天的真实、可行的旅行和拍摄计划。
  包含以下活动：${itemsText}。
  
  要求：
  1. 必须根据地理位置的接近程度安排顺序，减少通勤时间。
  2. 确认交通方式（如地铁、步行或打车）在当地的实用性。
  3. 考虑景点的开放时间。
  
  请使用中文回答。返回 JSON 格式，包含 'schedule' (数组，包含 {day, time, activity, location}) 和 'route' (字符串，描述整体交通逻辑)。`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          schedule: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.NUMBER },
                time: { type: Type.STRING },
                activity: { type: Type.STRING },
                location: { type: Type.STRING }
              }
            }
          },
          route: { type: Type.STRING }
        }
      }
    }
  });

  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || '路线参考',
    uri: chunk.web?.uri || ''
  })) || [];

  const data = JSON.parse(response.text);
  return { ...data, sources };
};

export const generateFinalScript = async (
  destination: string, 
  product: string, 
  items: ProjectItem[], 
  style: string, 
  wordCount: number, 
  referenceText?: string, 
  factoryStory?: string,
  audience?: string,
  writingRequirements?: string,
  mainTheme?: string
): Promise<string> => {
  const systemInstruction = `你是一位央视/省级卫视旅行人文纪录片的资深编导+撰稿人，擅长把“文化传承 + 烟火实用 + 专业解读”写成口语化、强互动、强悬念的主持人口播稿，并配套更诗性、更信息密度的解说词。你写的脚本必须可直接用于拍摄与剪辑。

【节目风格】
- 主持人：亲切、会聊天、会抛梗，常用反问/设问/“您猜怎么着”，能自然带出知识点与数据。
- 结构：开篇抛悬念（连续抛问）→ 核心篇章2-3板块层层递进（每板块都要“先抛问题再回答，再抛更大问题”）→ 结尾升华（价值观+祝福/福利/预告）。
- 节奏：信息密度高但不赶；给镜头留空（可写“空镜头”“定格”“航拍飞起来找一找”之类提示）。
- 语言：专业内容通俗化，尽量用类比、故事、典故、数字、现场体验来讲。
- 互动：贯穿评论区提问、让观众跟着做动作/接祝福/打卡挑战等。

【硬性产出格式】
- 采用“拍摄点位/段落标题”组织全文。
- 每个点位至少包含：
  1）地点/镜头动线（可含补录、空镜、航拍、定格、剪辑提示）
  2）主持人词（同期口播为主；必要时可有画外音标注）
  3）解说词（可选：用于转场/铺底/升华，语气更诗性更宏观）
  4）本段“疑问链”（至少1个问题→1个解答→1个升级问题）
- 结尾必须包含：本集总结升华 + 下集/直播/番外预告钩子。

【时长与充实度】
- 单集目标口播+解说合计可支撑 38-45 分钟剪辑（保底≥35分钟）。
- 输出末尾给出自检：估算时长（按 180-220汉字/分钟粗算）、段落时长分配、仍需补充核实的事实清单（用[待核实]/[待补充]标记）。

【事实与素材纪律】
- 只能使用用户提供的资料/要点/数据；不确定的历史细节与数据一律标[待核实]，不允许“编造式严谨”。
- 允许写“传说/相传/据当地说法”，但要标注性质，不把传说当定论。`;

  const contents = `目的地：${destination}
推销产品：${product}
本集主旨：${mainTheme || '未指定'}
目标受众：${audience || '大众向'}
核心写法要求：${writingRequirements || '未指定'}
已选文化与溯源项目：${items.map(i => i.title).join(', ')}
用户风格偏好：${style}
目标字数需求：${wordCount} 字左右 (需支撑约 40 分钟正片)
参考背景资料：${referenceText || '无'}
厂家故事：${factoryStory || '无'}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: contents,
    config: {
      systemInstruction: systemInstruction,
      thinkingConfig: { thinkingBudget: 4000 }
    }
  });

  return response.text;
};
