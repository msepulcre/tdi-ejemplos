/* Densidad gaussiana bivariante y marginales. Sin dependencias externas. */
(function () {
  'use strict';
  function normal(x, mu, sigma) {
    return Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));
  }
  function conjunta(x, y, p) {
    const u = (x - p.mu1) / p.sigma1, v = (y - p.mu2) / p.sigma2;
    const d = 1 - p.rho * p.rho;
    return Math.exp(-(u * u - 2 * p.rho * u * v + v * v) / (2 * d)) /
      (2 * Math.PI * p.sigma1 * p.sigma2 * Math.sqrt(d));
  }
  // La misma implementación se contrasta numéricamente con Python antes de publicar.
  if (typeof module !== 'undefined' && module.exports) module.exports = { normal, conjunta };
  if (typeof document === 'undefined') return;

  document.querySelectorAll('[data-gaussiana-conjunta]').forEach(function (root) {
    const defaults = { mu1: 0, mu2: 0, sigma1: 1, sigma2: 1, rho: 0.8, corte: 1 };
    const fields = [
      ['mu1', 'Media de Y₁ (μ₁)', -1.5, 1.5, 0.1],
      ['mu2', 'Media de Y₂ (μ₂)', -1.5, 1.5, 0.1],
      ['sigma1', 'Desviación típica de Y₁ (σ₁)', 0.4, 1.4, 0.1],
      ['sigma2', 'Desviación típica de Y₂ (σ₂)', 0.4, 1.4, 0.1],
      ['rho', 'Correlación (ρ)', -0.95, 0.95, 0.05],
      ['corte', 'Línea rosa: distancia a μ₁ en σ₁', -2, 2, 0.1]
    ];
    root.innerHTML = `<style>
      .tdi-gauss{background:#f6fafc;border:1px solid #cddfe9;border-radius:14px;padding:22px;max-width:1080px;margin:20px auto;color:#172c3a;font:16px/1.5 system-ui,sans-serif}
      .tdi-gauss h3{margin:0 0 8px;font-size:22px;color:#133b55}.tdi-gauss p{margin:8px 0 14px}
      .tdi-gauss .controles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 24px}
      .tdi-gauss label{display:block;font-size:14px;font-weight:600}.tdi-gauss output{float:right;font-variant-numeric:tabular-nums;color:#005f80}
      .tdi-gauss input[type=range]{display:block;width:100%;margin:10px 0;accent-color:#126b9e;cursor:pointer}
      .tdi-gauss .botones{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 16px}
      .tdi-gauss button{background:white;border:1px solid #8baebb;border-radius:7px;padding:8px 12px;color:#17455d;font:inherit;font-size:14px;cursor:pointer}
      .tdi-gauss button:hover{background:#e4f0f6}.tdi-gauss button:focus-visible,.tdi-gauss input:focus-visible{outline:3px solid #d16b00;outline-offset:3px}
      .tdi-gauss canvas{display:block;width:100%;max-width:840px;height:auto;margin:auto;background:white;border-radius:8px}
      .tdi-gauss .lectura{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:14px 0}
      .tdi-gauss .dato{padding:10px;background:white;border-radius:7px;border:1px solid #dce7ec;font-size:14px}
      .tdi-gauss .dato strong{display:block;font-size:19px;font-variant-numeric:tabular-nums}.tdi-gauss .nota{font-size:14px;color:#415e6b}
      @media(max-width:650px){.tdi-gauss{padding:12px}.tdi-gauss .controles{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tdi-gauss .lectura{grid-template-columns:1fr}.tdi-gauss h3{font-size:20px}}
    </style>
    <section class="tdi-gauss" aria-label="Explorador de densidad conjunta y marginales">
      <h3>Una distribución conjunta, dos marginales</h3>
      <p>Cambia las medias, las desviaciones típicas y la correlación. Los controles actualizan la figura directamente en esta página.</p>
      <div class="controles">${fields.map(([key, label, min, max, step]) => `<div><label for="gauss-${key}">${label}<output for="gauss-${key}" data-value="${key}"></output></label><input id="gauss-${key}" data-param="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${defaults[key]}"></div>`).join('')}</div>
      <div class="botones"><button type="button" data-rho="0.8">ρ = +0,8</button><button type="button" data-rho="0">ρ = 0</button><button type="button" data-rho="-0.8">ρ = −0,8</button><button type="button" data-reset>Restablecer todo</button></div>
      <canvas width="840" height="830" role="img" aria-label="Densidad conjunta azul con marginal de Y uno verde arriba y de Y dos naranja a la derecha"></canvas>
      <div class="lectura" aria-live="polite" aria-atomic="true"></div>
      <p class="interpretacion"></p>
      <p class="nota">Los ejes de Y₁ e Y₂ se mantienen entre −5 y 5 para apreciar los cambios de posición y anchura. La ventana dibujada es finita; las marginales teóricas integran de −∞ a ∞. La escala de azul se ajusta al máximo de la densidad conjunta en cada configuración.</p>
    </section>`;
    const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
    const format = (x, digits = 2) => x.toLocaleString('es-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const inputs = Object.fromEntries(fields.map(([k]) => [k, root.querySelector(`[data-param="${k}"]`)]));
    const joint = { x: 82, y: 224, w: 520, h: 520 };
    const top = { x: 82, y: 66, w: 520, h: 116 };
    const right = { x: 636, y: 224, w: 132, h: 520 };
    const sx = x => joint.x + (x + 5) * joint.w / 10;
    const sy = y => joint.y + (5 - y) * joint.h / 10;
    function text(s, x, y, color = '#254353', align = 'left', size = 17) {
      ctx.font = `${size}px system-ui,sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
    }
    function line(x1, y1, x2, y2, color, dash = []) {
      ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash(dash);
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    }
    function frame(box) {
      ctx.strokeStyle = '#677d89'; ctx.lineWidth = 1; ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
    function curve(points, start, end, color, fill) {
      ctx.beginPath(); ctx.moveTo(...start); points.forEach(pt => ctx.lineTo(...pt)); ctx.lineTo(...end); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.beginPath(); points.forEach((pt, i) => i ? ctx.lineTo(...pt) : ctx.moveTo(...pt));
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
    }
    function render() {
      const p = Object.fromEntries(fields.map(([k]) => [k, Number(inputs[k].value)]));
      fields.forEach(([k]) => { root.querySelector(`[data-value="${k}"]`).textContent = format(p[k]); });
      const cut = p.mu1 + p.corte * p.sigma1;
      const fcut = normal(cut, p.mu1, p.sigma1);
      const peak = conjunta(p.mu1, p.mu2, p);
      // Usamos resolución lógica fija y escalamos para pantallas de alta densidad.
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = 840 * scale; canvas.height = 830 * scale; ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 840, 830);
      text('Densidad marginal de Y₁', top.x, 30, '#20802c', 'left', 21);
      text('fY₁(y₁) = ∫ fY(y₁, y₂) dy₂', top.x, 52, '#20802c', 'left', 16);
      text('Densidad conjunta', joint.x, 210, '#155788', 'left', 21);
      text('Marginal de Y₂', right.x - 5, 192, '#bf6500', 'left', 18);
      text('fY₂(y₂)', right.x, 214, '#bf6500', 'left', 17);
      // Bandas de nivel de la densidad. El color representa f / f_máx.
      const palette = ['#f2f7fc', '#e0ecf7', '#c6dbef', '#9ecae1', '#6baed6', '#4292c6', '#2171b5', '#08519c', '#08306b'];
      const step = 2;
      for (let j = 0; j < joint.h; j += step) {
        const y = 5 - (j + step / 2) * 10 / joint.h;
        for (let i = 0; i < joint.w; i += step) {
          const x = -5 + (i + step / 2) * 10 / joint.w;
          const level = Math.min(8, Math.floor(conjunta(x, y, p) / peak * 9));
          ctx.fillStyle = palette[level]; ctx.fillRect(joint.x + i, joint.y + j, step, step);
        }
      }
      for (let t = -4; t <= 4; t += 2) {
        line(sx(t), joint.y, sx(t), joint.y + joint.h, '#c6d1db', [2, 4]);
        line(joint.x, sy(t), joint.x + joint.w, sy(t), '#c6d1db', [2, 4]);
        line(sx(t), top.y, sx(t), top.y + top.h, '#dbe4de', [2, 4]);
        line(right.x, sy(t), right.x + right.w, sy(t), '#e6dfd3', [2, 4]);
        text(String(t), sx(t), joint.y + joint.h + 25, undefined, 'center');
        text(String(t), joint.x - 12, sy(t) + 6, undefined, 'right');
      }
      const max1 = 1.12 / (p.sigma1 * Math.sqrt(2 * Math.PI));
      const max2 = 1.12 / (p.sigma2 * Math.sqrt(2 * Math.PI));
      const py = f => top.y + top.h * (1 - f / max1);
      const px = f => right.x + right.w * f / max2;
      const xs = Array.from({ length: 501 }, (_, i) => -5 + i / 50);
      curve(xs.map(x => [sx(x), py(normal(x, p.mu1, p.sigma1))]), [top.x, top.y + top.h], [top.x + top.w, top.y + top.h], '#238329', '#d1e7cd');
      curve(xs.map(y => [px(normal(y, p.mu2, p.sigma2)), sy(y)]), [right.x, sy(-5)], [right.x, sy(5)], '#ef8700', '#ffead0');
      [0, max1 / 2, max1].forEach(f => { text(format(f), top.x - 9, py(f) + 5, '#386543', 'right', 14); });
      [0, max2 / 2, max2].forEach(f => { text(format(f), px(f), right.y + right.h + 25, '#9b5c17', 'center', 14); });
      line(sx(cut), joint.y, sx(cut), joint.y + joint.h, '#d84b7e', [7, 5]);
      line(sx(cut), top.y + top.h, sx(cut), py(fcut), '#d84b7e', [5, 4]);
      ctx.beginPath(); ctx.arc(sx(cut), py(fcut), 5, 0, 2 * Math.PI); ctx.fillStyle = '#d84b7e'; ctx.fill();
      text(`y₁ = ${format(cut)}`, sx(cut), joint.y + joint.h - 12, '#a32655', 'center', 15);
      [joint, top, right].forEach(frame);
      text('Componente y₁', joint.x + joint.w / 2, 800, undefined, 'center', 20);
      ctx.save(); ctx.translate(26, joint.y + joint.h / 2); ctx.rotate(-Math.PI / 2); text('Componente y₂', 0, 0, undefined, 'center', 20); ctx.restore();
      text('Densidad', right.x + right.w / 2, 800, '#9b5c17', 'center', 17);
      // Leyenda del color, expresada en valores de densidad para esta configuración.
      palette.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(654, 86 + (8 - i) * 8, 23, 8); });
      text(format(peak, 3), 685, 97, '#155788', 'left', 14); text('0', 685, 160, '#155788', 'left', 14);
      text('Densidad', 632, 65, '#155788', 'left', 15);
      root.querySelector('.lectura').innerHTML = `<div class="dato">Covarianza = ρ σ₁ σ₂<strong>${format(p.rho * p.sigma1 * p.sigma2, 3)}</strong></div><div class="dato">Marginal en y₁ = ${format(cut)}<strong>fY₁ = ${format(fcut, 3)}</strong></div><div class="dato">Máximo de la conjunta<strong>${format(peak, 3)}</strong></div>`;
      root.querySelector('.interpretacion').textContent = p.rho === 0
        ? 'ρ = 0: en este modelo conjuntamente gaussiano las variables son independientes. La densidad conjunta es el producto de las dos marginales.'
        : `Correlación ${p.rho > 0 ? 'positiva: los valores por encima de sus medias tienden a aparecer juntos' : 'negativa: un valor por encima de su media tiende a acompañar a otro por debajo de la suya'}. Si solo cambias ρ, las dos marginales y el valor verde de la línea rosa se mantienen.`;
      canvas.setAttribute('aria-label', `Densidad gaussiana conjunta con medias ${format(p.mu1)} y ${format(p.mu2)}, desviaciones ${format(p.sigma1)} y ${format(p.sigma2)}, correlación ${format(p.rho)}. Marginal verde arriba y naranja a la derecha. Línea rosa en y uno igual a ${format(cut)}.`);
    }
    Object.values(inputs).forEach(input => input.addEventListener('input', render));
    root.querySelectorAll('[data-rho]').forEach(button => button.addEventListener('click', () => { inputs.rho.value = button.dataset.rho; render(); }));
    root.querySelector('[data-reset]').addEventListener('click', () => { Object.keys(defaults).forEach(k => { inputs[k].value = defaults[k]; }); render(); });
    render();
  });
}());
