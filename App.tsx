
import React, { useState, useEffect } from 'react';
import { AppStep, ProjectItem, FactCheckResult, TravelPlan } from './types';
import * as gemini from './geminiService';
import { marked } from 'marked';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>(AppStep.INITIAL_INPUT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data State
  const [destination, setDestination] = useState('');
  const [product, setProduct] = useState('');
  const [audience, setAudience] = useState('');
  const [writingRequirements, setWritingRequirements] = useState('');
  
  const [proposals, setProposals] = useState<ProjectItem[]>([]);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [factCheck, setFactCheck] = useState<FactCheckResult | null>(null);
  const [travelPlan, setTravelPlan] = useState<(TravelPlan & { sources?: any[] }) | null>(null);
  
  // Script State
  const [scriptStyle, setScriptStyle] = useState('央视人文纪录片风格');
  const [wordCount, setWordCount] = useState(8000);
  const [mainTheme, setMainTheme] = useState(''); // 本集主旨
  const [referenceText, setReferenceText] = useState('');
  const [factoryStory, setFactoryStory] = useState('');
  const [finalScript, setFinalScript] = useState('');

  const handleStartPlanning = async () => {
    if (!destination || !product) return;
    setLoading(true);
    setError(null);
    try {
      const items = await gemini.getProjectProposals(destination, product);
      setProposals(items);
      setStep(AppStep.ITEM_SELECTION);
    } catch (err) {
      setError('无法获取项目建议。请检查您的输入并重试。');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleItem = (id: string) => {
    setSelectedItemIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleConfirmSelection = async () => {
    if (selectedItemIds.length === 0) return;
    setLoading(true);
    try {
      const selectedItems = proposals.filter(p => selectedItemIds.includes(p.id));
      const res = await gemini.factCheckItems(selectedItems);
      setFactCheck(res.result);
      setStep(AppStep.FACT_CHECK);
    } catch (err) {
      setError('事实校验失败。');
    } finally {
      setLoading(false);
    }
  };

  const handleToPlanning = async () => {
    setLoading(true);
    try {
      const selectedItems = proposals.filter(p => selectedItemIds.includes(p.id));
      const plan = await gemini.generateTravelPlan(destination, selectedItems);
      setTravelPlan(plan);
      setStep(AppStep.PLANNING);
    } catch (err) {
      setError('生成计划失败。');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateScript = async () => {
    setLoading(true);
    try {
      const selectedItems = proposals.filter(p => selectedItemIds.includes(p.id));
      const script = await gemini.generateFinalScript(
        destination,
        product,
        selectedItems,
        scriptStyle,
        wordCount,
        referenceText,
        factoryStory,
        audience,
        writingRequirements,
        mainTheme
      );
      setFinalScript(script);
      setStep(AppStep.SCRIPT_GEN);
    } catch (err) {
      setError('文稿生成失败。');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setReferenceText(ev.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="ctrip-gradient py-4 px-6 text-white shadow-md">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-clapperboard text-2xl text-yellow-400"></i>
            <h1 className="text-xl font-bold tracking-tight text-white">文旅纪录片创作引擎</h1>
          </div>
          <div className="hidden md:flex gap-4 text-sm font-medium">
            <span className={step >= 1 ? "opacity-100" : "opacity-50"}>第一步: 探索</span>
            <i className="fa-solid fa-chevron-right opacity-30"></i>
            <span className={step >= 3 ? "opacity-100" : "opacity-50"}>第二步: 校验</span>
            <i className="fa-solid fa-chevron-right opacity-30"></i>
            <span className={step >= 4 ? "opacity-100" : "opacity-50"}>第三步: 规划</span>
            <i className="fa-solid fa-chevron-right opacity-30"></i>
            <span className={step >= 5 ? "opacity-100" : "opacity-50"}>第四步: 编导撰稿</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto py-10 px-4">
        {/* Step 1: Input */}
        {step === AppStep.INITIAL_INPUT && (
          <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-xl p-8 border border-slate-100 transition-all">
            <div className="flex items-center gap-3 mb-6">
               <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                  <i className="fa-solid fa-pen-fancy"></i>
               </div>
               <h2 className="text-2xl font-bold text-slate-800">创作中心：定义选题</h2>
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">目标旅行地 (拍摄主场)</label>
                  <div className="relative">
                    <i className="fa-solid fa-location-dot absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input 
                      type="text" 
                      placeholder="例如：云南大理 / 捷克布拉格" 
                      className="w-full pl-12 pr-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">目标推销产品 (故事核心)</label>
                  <div className="relative">
                    <i className="fa-solid fa-box-open absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input 
                      type="text" 
                      placeholder="例如：手工扎染丝巾 / 特色有机咖啡" 
                      className="w-full pl-12 pr-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition"
                      value={product}
                      onChange={(e) => setProduct(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-50">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex justify-between">
                    <span>受众 (可选)</span>
                    <span className="text-[10px] text-slate-400 font-normal mt-1 uppercase">Target Audience</span>
                  </label>
                  <div className="relative">
                    <i className="fa-solid fa-users absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input 
                      type="text" 
                      placeholder="例如：大众向 / 中老年人 / 小朋友" 
                      className="w-full pl-12 pr-4 py-3 rounded-lg border border-slate-100 bg-slate-50/30 focus:bg-white focus:ring-2 focus:ring-blue-400 outline-none transition"
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex justify-between">
                    <span>写法要求 (可选)</span>
                    <span className="text-[10px] text-slate-400 font-normal mt-1 uppercase">Writing Requirements</span>
                  </label>
                  <div className="relative">
                    <i className="fa-solid fa-scroll absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input 
                      type="text" 
                      placeholder="例如：开篇连续抛问 / 结尾价值升华" 
                      className="w-full pl-12 pr-4 py-3 rounded-lg border border-slate-100 bg-slate-50/30 focus:bg-white focus:ring-2 focus:ring-blue-400 outline-none transition"
                      value={writingRequirements}
                      onChange={(e) => setWritingRequirements(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <button 
                onClick={handleStartPlanning}
                disabled={loading || !destination || !product}
                className="w-full ctrip-bg-blue hover:bg-blue-600 text-white font-bold py-4 rounded-lg shadow-lg disabled:opacity-50 flex justify-center items-center gap-2 transition-all transform hover:scale-[1.01]"
              >
                {loading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>}
                调研 9 个文化点 + 1 个溯源产地
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Selection */}
        {step === AppStep.ITEM_SELECTION && (
          <div className="animate-fade-in max-w-6xl mx-auto">
            <h2 className="text-2xl font-bold mb-6 text-slate-800 flex items-center gap-2">
              <button onClick={() => setStep(AppStep.INITIAL_INPUT)} className="p-2 hover:bg-slate-200 rounded-full transition"><i className="fa-solid fa-arrow-left text-sm"></i></button>
              选择脚本包含的点位 (10 个候选)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {proposals.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => handleToggleItem(item.id)}
                  className={`cursor-pointer p-5 rounded-xl border-2 transition-all relative overflow-hidden flex flex-col justify-between ${
                    selectedItemIds.includes(item.id) 
                      ? 'border-blue-500 bg-blue-50 shadow-md' 
                      : 'border-white bg-white hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div>
                    <div className={`absolute top-0 right-0 w-10 h-10 flex items-center justify-center ${item.type === 'product' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                       <i className={item.type === 'product' ? "fa-solid fa-seedling" : "fa-solid fa-masks-theater"}></i>
                    </div>
                    <h3 className="font-bold text-lg mb-2 pr-8">{item.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{item.description}</p>
                  </div>
                  {selectedItemIds.includes(item.id) && (
                    <div className="text-blue-600 font-bold text-sm flex items-center gap-1">
                      <i className="fa-solid fa-check-circle"></i> 已选入脚本点位
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="sticky bottom-6 flex justify-center">
              <button 
                onClick={handleConfirmSelection}
                disabled={loading || selectedItemIds.length === 0}
                className="ctrip-bg-blue hover:bg-blue-600 text-white font-bold py-3 px-12 rounded-full shadow-2xl flex items-center gap-2 disabled:opacity-50 transition-all transform hover:scale-105"
              >
                {loading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-route"></i>}
                进入深度事实校验
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Fact Check */}
        {step === AppStep.FACT_CHECK && factCheck && (
          <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-xl overflow-hidden border border-slate-200 animate-fade-in">
             <div className="p-6 border-b bg-slate-50 flex justify-between items-center">
               <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                 <i className="fa-solid fa-clipboard-check text-green-500"></i> AI 编导事实校验报告
               </h2>
               <div className="flex gap-2">
                 <button onClick={() => setStep(AppStep.ITEM_SELECTION)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-md transition">返回重选</button>
                 <button onClick={handleToPlanning} className="px-6 py-2 text-sm font-bold bg-green-600 text-white rounded-md hover:bg-green-700 transition">确定并进入规划</button>
               </div>
             </div>
             <div className="p-8">
               <div className="mb-8 p-5 bg-orange-50 border-l-4 border-orange-400 text-orange-800 rounded-r-lg">
                 <div className="flex items-center gap-2 mb-2 font-bold text-sm">
                    <i className="fa-solid fa-triangle-exclamation"></i>
                    编导提示：拍摄风险预警
                 </div>
                 <p className="text-sm leading-relaxed">
                   以下报告已通过联网验证点位现状。请注意：纪录片拍摄通常需要额外的<b>场地进入许可(Permit)</b>，请协调制片团队进行最终确认。
                 </p>
               </div>
               
               <div 
                  className="prose prose-slate max-w-none mb-8 text-slate-700 font-sans"
                  dangerouslySetInnerHTML={{ __html: marked.parse(factCheck.details) }}
               />

               {factCheck.sources.length > 0 && (
                 <div className="pt-6 border-t border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-3 text-sm uppercase tracking-wider flex items-center gap-2">
                      <i className="fa-solid fa-magnifying-glass-location text-blue-500"></i> 数据支持与来源
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {factCheck.sources.map((s, idx) => (
                        <a key={idx} href={s.uri} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-blue-100 rounded-full text-xs text-blue-600 font-medium transition group">
                          <i className="fa-solid fa-link group-hover:rotate-45 transition-transform"></i> {s.title}
                        </a>
                      ))}
                    </div>
                 </div>
               )}
             </div>
          </div>
        )}

        {/* Step 4: Travel Plan & Planning */}
        {step === AppStep.PLANNING && travelPlan && (
          <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
            <div className="bg-white rounded-xl shadow-xl p-8 border border-slate-100">
              <h2 className="text-2xl font-bold mb-6 flex justify-between items-center text-slate-800">
                <span>拍摄动线与交通逻辑 (联网可行性验证)</span>
                <div className="flex gap-2 text-sm font-normal">
                   <button onClick={handleToPlanning} className="flex items-center gap-1 text-blue-500 hover:text-blue-700 transition"><i className="fa-solid fa-rotate"></i> 重新规划</button>
                </div>
              </h2>
              <div className="space-y-4 mb-8">
                {travelPlan.schedule.map((item, idx) => (
                  <div key={idx} className="flex gap-4 p-4 border-l-4 border-blue-500 bg-blue-50/50 rounded-r-lg transition hover:bg-blue-50">
                    <div className="min-w-[80px] font-bold text-blue-600 uppercase">DAY {item.day}</div>
                    <div className="min-w-[100px] text-slate-500 text-sm font-medium tracking-tighter uppercase">{item.time}</div>
                    <div>
                      <div className="font-bold text-slate-800">{item.activity}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <i className="fa-solid fa-location-dot text-[10px]"></i> {item.location}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 mb-6">
                <h3 className="font-bold text-slate-700 mb-2 flex items-center gap-2">
                  <i className="fa-solid fa-video text-blue-500"></i> 制片交通建议
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm italic">{travelPlan.route}</p>
              </div>

              {travelPlan.sources && travelPlan.sources.length > 0 && (
                 <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest">路网与地理验证参考</h4>
                    <div className="flex flex-wrap gap-2">
                      {travelPlan.sources.map((s, idx) => (
                        <a key={idx} href={s.uri} target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-400 hover:underline">
                          #{idx + 1} {s.title}
                        </a>
                      ))}
                    </div>
                 </div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-xl p-8 border border-slate-100">
              <h2 className="text-2xl font-bold mb-6 text-slate-800">编导撰稿参数：深度脚本配置</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex justify-between">
                    <span>本集主旨 (核心灵魂)</span>
                    <span className="text-[10px] text-slate-400 font-normal mt-1 uppercase">Main Theme</span>
                  </label>
                  <div className="relative">
                    <i className="fa-solid fa-lightbulb absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input 
                      type="text" 
                      placeholder="例如：跨越千年的手作温度 / 被遗忘的丝绸之路角落..." 
                      className="w-full pl-12 pr-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition"
                      value={mainTheme}
                      onChange={(e) => setMainTheme(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">脚本语态与风格</label>
                  <select 
                    className="w-full p-3 border rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    value={scriptStyle}
                    onChange={(e) => setScriptStyle(e.target.value)}
                  >
                    <option>央视人文纪录片风格 (严谨、诗意、厚重)</option>
                    <option>省级卫视大片风格 (快节奏、强视觉、故事性)</option>
                    <option>B站深度人文 VLOG (亲切、会聊、高密度)</option>
                    <option>Discovery 探秘风格 (悬疑、科学、现场感)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">目标时长匹配 (预估字数)</label>
                  <div className="flex items-center gap-3">
                    <input 
                      type="number" 
                      className="flex-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      value={wordCount}
                      onChange={(e) => setWordCount(parseInt(e.target.value))}
                    />
                    <span className="text-sm text-slate-500 font-medium">字 (约可支撑 {Math.round(wordCount / 200)} 分钟)</span>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">品牌故事 / 厂家核心资料 (将深度嵌入溯源章节)</label>
                  <textarea 
                    className="w-full p-3 border rounded-lg h-24 focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="输入品牌历史、独特工艺或产品核心卖点，编导会将其转化为纪录片叙事..."
                    value={factoryStory}
                    onChange={(e) => setFactoryStory(e.target.value)}
                  ></textarea>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">参考脚本/语气范文上传 (让 AI 学习您的创作笔触)</label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-md hover:border-blue-400 transition cursor-pointer group">
                    <div className="space-y-1 text-center">
                      <i className="fa-solid fa-scroll text-3xl text-slate-400 mb-2 group-hover:text-blue-400 transition"></i>
                      <div className="flex text-sm text-slate-600">
                        <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none">
                          <span>上传参考脚本</span>
                          <input type="file" className="sr-only" onChange={handleFileUpload} />
                        </label>
                        <p className="pl-1">或直接粘贴至资料区</p>
                      </div>
                      <p className="text-xs text-slate-400">支持分析语气、句式结构与专业词汇</p>
                      {referenceText && <p className="text-xs text-green-600 font-bold mt-2"><i className="fa-solid fa-check"></i> 编导已读取参考样本！</p>}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <button onClick={() => setStep(AppStep.FACT_CHECK)} className="px-8 py-3 bg-slate-100 text-slate-600 font-bold rounded-lg hover:bg-slate-200 transition">返回校验页</button>
                <button 
                  onClick={handleGenerateScript}
                  disabled={loading}
                  className="px-10 py-3 ctrip-bg-blue text-white font-bold rounded-lg shadow-lg hover:bg-blue-600 transition flex items-center gap-2 transform hover:scale-105"
                >
                  {loading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-microphone-lines"></i>}
                  开始撰写 40 分钟级纪录片脚本
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Final Script */}
        {step === AppStep.SCRIPT_GEN && finalScript && (
          <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-2xl overflow-hidden animate-slide-up border border-slate-100">
            <div className="ctrip-gradient p-8 text-white relative">
              <button 
                onClick={() => setStep(AppStep.PLANNING)}
                className="absolute left-6 top-8 text-white/70 hover:text-white transition"
              >
                <i className="fa-solid fa-chevron-left text-xl"></i>
              </button>
              <h2 className="text-2xl font-bold text-center tracking-widest">大型人文纪录片拍摄脚本</h2>
              <div className="mt-2 text-center text-white/80 text-xs uppercase tracking-tighter">
                PRODUCED BY DOCUMENTARY ENGINE | DESTINATION: {destination}
              </div>
            </div>
            <div className="p-10">
              <div className="grid grid-cols-3 gap-2 mb-10 text-center text-xs font-bold uppercase tracking-widest">
                <div className="p-3 bg-blue-50 text-blue-700 rounded-lg border border-blue-100">60% 文旅叙事</div>
                <div className="p-3 bg-orange-50 text-orange-700 rounded-lg border border-orange-100">30% 品牌溯源</div>
                <div className="p-3 bg-green-50 text-green-700 rounded-lg border border-green-100">10% 价值转化</div>
              </div>
              
              <div className="bg-slate-50 p-6 rounded-lg border-l-4 border-slate-300 mb-8 italic text-slate-500 text-sm">
                编导语：本脚本已为您设计完整的“疑问链”闭环。拍摄时请注意镜头留白，给后期解说词预留情感空间。
              </div>

              {/* Markdown 渲染脚本 */}
              <div 
                className="prose prose-blue max-w-none text-slate-800 font-sans leading-relaxed border-l-4 border-slate-100 pl-8 mb-12"
                dangerouslySetInnerHTML={{ __html: marked.parse(finalScript) }}
              />
              
              <div className="mt-10 pt-10 border-t flex flex-col sm:flex-row justify-center gap-4">
                 <button 
                  onClick={() => {
                    const blob = new Blob([finalScript], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `纪录片脚本-${destination}.txt`;
                    a.click();
                  }}
                  className="px-8 py-3 bg-slate-800 text-white font-bold rounded-lg hover:bg-black transition flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-file-export"></i> 导出拍摄逐字稿
                </button>
                <button 
                  onClick={handleGenerateScript}
                  className="px-8 py-3 border-2 border-blue-500 text-blue-500 font-bold rounded-lg hover:bg-blue-50 transition flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-wand-sparkles"></i> 润色/重新撰写
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="max-w-4xl mx-auto mt-6 p-4 bg-red-50 border-2 border-red-200 text-red-600 rounded-lg flex items-center gap-3 animate-shake">
            <i className="fa-solid fa-triangle-exclamation"></i>
            <span className="font-medium">{error}</span>
          </div>
        )}
      </main>

      <footer className="py-12 text-center text-slate-400 text-xs">
        <div className="mb-4 flex justify-center gap-8 opacity-50 grayscale">
            <i className="fa-solid fa-video text-xl"></i>
            <i className="fa-solid fa-microphone-lines text-xl"></i>
            <i className="fa-solid fa-film text-xl"></i>
        </div>
        <div className="mb-2">
          &copy; 2024 文旅纪录片创作引擎 TravelContent Pro &middot; Powered by Gemini 2.5/3.0
        </div>
        <p className="opacity-70 px-4">专业内容产出，仅供内容创作参考。请在实际拍摄前核实点位最新状态及拍摄许可。</p>
      </footer>
    </div>
  );
};

export default App;
