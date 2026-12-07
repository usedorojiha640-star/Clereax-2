import React, { useState } from 'react';
import site from '../site.config.js';
import { themes } from './themes.js';

// Этот компонент доступен только в локальном режиме разработки.
export default function ThemePanel({ selected, onChange }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setMessage('Сохраняем…');
    try {
      const response = await fetch('/__theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: selected }),
      });
      if (!response.ok) throw new Error('Не удалось сохранить. Измените theme в site.config.js.');
      setMessage('Сохранено в site.config.js');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <aside className="theme-editor" aria-label="Настройка цвета сайта">
      <button className="theme-toggle" type="button" aria-expanded={open} aria-controls="theme-controls" onClick={() => setOpen(!open)}>
        <span className="theme-dot" aria-hidden="true" />Цвет сайта
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="theme-controls" id="theme-controls">
          <p>Выберите цвет и сохраните его для следующей сборки.</p>
          <div className="theme-swatches" role="group" aria-label="Цветовая тема">
            {Object.entries(themes).map(([key, theme]) => (
              <button key={key} type="button" aria-label={theme.label} title={theme.label}
                aria-pressed={selected === key} style={{ '--swatch': `hsl(${theme.hue} 75% 58%)` }}
                onClick={() => { onChange(key); setMessage(''); }}>
                {selected === key ? '✓' : ''}
              </button>
            ))}
          </div>
          <div className="theme-panel-actions">
            <button className="theme-save" type="button" disabled={saving} onClick={save}>Сохранить</button>
            <button type="button" disabled={saving} onClick={() => { onChange(site.theme); setMessage(''); }}>Сбросить</button>
          </div>
          <p className="theme-feedback" role="status">{message}</p>
        </div>
      )}
    </aside>
  );
}
