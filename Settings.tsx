import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { getSettings, saveSettings } from '../services/storageService';
import { getJapaneseVoices, speakText } from '../services/ttsService';
import { Settings as SettingsType } from '../types';
import { Volume2, Settings as SettingsIcon } from 'lucide-react';

const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SettingsType>({
    voiceURI: null,
    speed: 1.0,
    fontSize: 'base',
  });
  
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    setSettings(getSettings());
    
    // Voices load asynchronously in some browsers
    const loadVoices = () => {
      const voices = getJapaneseVoices();
      setAvailableVoices(voices);
      if (voices.length > 0 && !settings.voiceURI) {
        // Default to first JP voice if none selected
      }
    };
    
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    return () => {
       window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const handleChange = (key: keyof SettingsType, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const testVoice = () => {
    speakText("こんにちは。これはテスト音声です。", settings.speed, settings.voiceURI);
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <SettingsIcon className="text-forest-600" /> 设置
        </h1>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-8">
          
          {/* TTS Section */}
          <div>
            <h2 className="text-lg font-bold text-forest-800 mb-4 pb-2 border-b border-slate-100">语音合成 (TTS)</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">选择语音</label>
                <div className="flex gap-2">
                   <select 
                     className="flex-1 p-2 rounded-lg border border-slate-200 bg-slate-50"
                     value={settings.voiceURI || ''}
                     onChange={(e) => handleChange('voiceURI', e.target.value)}
                   >
                     {availableVoices.length === 0 && <option value="">默认 (系统语音)</option>}
                     {availableVoices.map(v => (
                       <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>
                     ))}
                   </select>
                   <button 
                     onClick={testVoice}
                     className="px-4 py-2 bg-forest-100 text-forest-700 rounded-lg hover:bg-forest-200 transition-colors"
                   >
                     <Volume2 className="w-5 h-5" />
                   </button>
                </div>
                {availableVoices.length === 0 && (
                  <p className="text-xs text-orange-500 mt-2">未检测到日语语音，将使用系统默认语音。</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">默认语速: {settings.speed}x</label>
                <input 
                  type="range" 
                  min="0.25" 
                  max="1.25" 
                  step="0.05"
                  value={settings.speed}
                  onChange={(e) => handleChange('speed', parseFloat(e.target.value))}
                  className="w-full accent-forest-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>很慢</span>
                  <span>正常</span>
                  <span>很快</span>
                </div>
              </div>
            </div>
          </div>

          {/* Appearance */}
          <div>
            <h2 className="text-lg font-bold text-forest-800 mb-4 pb-2 border-b border-slate-100">界面显示</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">日语字体大小</label>
              <div className="grid grid-cols-3 gap-3">
                {(['sm', 'base', 'lg'] as const).map(size => (
                  <button
                    key={size}
                    onClick={() => handleChange('fontSize', size)}
                    className={`py-3 border rounded-xl font-jp ${
                      settings.fontSize === size 
                      ? 'border-forest-500 bg-forest-50 text-forest-900 ring-1 ring-forest-500' 
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <span className={size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl' : 'text-lg'}>あ</span>
                    <span className="block text-xs mt-1 capitalize">{size === 'sm' ? '小' : size === 'base' ? '中' : '大'}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
};

export default SettingsPage;