import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createStoneFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [cColor, ctx] = makeCanvas(512, 512);
  const [cBump, bCtx] = makeCanvas(512, 512);

  // Dark volcanic courtyard stone tiles (Indonesian andesite feel)
  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const step = 512 / tiles;
  const gap = 8;

  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const offsetX = row % 2 === 0 ? 0 : step * 0.5;
      const x = (col * step + offsetX) % 512;
      const y = row * step;

      const drawTile = (tx: number) => {
        const shade = 44 + ((row * 7 + col * 13) % 14);
        ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 12})`;
        ctx.fillRect(tx + gap * 0.5, y + gap * 0.5, step - gap, step - gap);

        bCtx.fillStyle = `rgb(${150 + ((row + col) % 3) * 18}, ${150 + ((row + col) % 3) * 18}, ${150 + ((row + col) % 3) * 18})`;
        bCtx.fillRect(tx + gap * 0.5, y + gap * 0.5, step - gap, step - gap);

        // Subtle stone speckle grain
        for (let i = 0; i < 65; i++) {
          const sx = tx + gap + Math.random() * (step - gap * 2);
          const sy = y + gap + Math.random() * (step - gap * 2);
          const r = 1 + Math.random() * 2.5;
          const v = shade + (Math.random() * 24 - 12);
          ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 10}, 0.55)`;
          ctx.fillRect(sx, sy, r, r);

          const bv = 120 + Math.random() * 80;
          bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.45)`;
          bCtx.fillRect(sx, sy, r, r);
        }
      };

      drawTile(x);
      if (x + step > 512) {
        drawTile(x - 512);
      }
    }
  }

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 7);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(7, 7);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#5a3a24';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 90; i++) {
    const y = Math.random() * 256;
    const h = 1 + Math.random() * 4;
    const tone = Math.random() > 0.5 ? 'rgba(116,74,42,0.45)' : 'rgba(54,30,16,0.45)';
    ctx.fillStyle = tone;
    ctx.fillRect(0, y, 256, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBambooWeaveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c89e52';
  ctx.fillRect(0, 0, 256, 256);

  const cell = 16;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const checker = ((x / cell) + (y / cell)) % 2 === 0;
      ctx.fillStyle = checker ? '#d8b068' : '#b2843e';
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = 'rgba(72, 46, 18, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCharcoalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#181414';
  ctx.fillRect(0, 0, 256, 256);

  // Glowing ember cracks + matte dark briquettes
  for (let i = 0; i < 85; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 8 + Math.random() * 20;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const hot = Math.random() > 0.45;
    if (hot) {
      grad.addColorStop(0, '#ff6d1f');
      grad.addColorStop(0.45, '#b82914');
      grad.addColorStop(1, 'rgba(24,20,20,0)');
    } else {
      grad.addColorStop(0, '#302929');
      grad.addColorStop(0.7, '#1d1818');
      grad.addColorStop(1, 'rgba(18,14,14,0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSkylineWindowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#0e1424';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 14; y < 500; y += 16) {
    const rowLitChance = Math.random() * 0.55 + 0.15;
    for (let x = 10; x < 246; x += 22) {
      if (Math.random() < rowLitChance) {
        const warm = Math.random();
        ctx.fillStyle =
          warm > 0.35
            ? `rgba(255, ${198 + Math.floor(Math.random() * 45)}, ${120 + Math.floor(Math.random() * 40)}, ${0.55 + Math.random() * 0.42})`
            : `rgba(140, 210, 255, ${0.42 + Math.random() * 0.4})`;
        ctx.fillRect(x, y, 12, 8);
      } else {
        ctx.fillStyle = 'rgba(22, 32, 54, 0.9)';
        ctx.fillRect(x, y, 12, 8);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 244, 215, 0.92)');
  grad.addColorStop(0.55, 'rgba(255, 196, 110, 0.34)');
  grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmokeSpriteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(230, 232, 240, 0.55)');
  grad.addColorStop(0.5, 'rgba(180, 190, 210, 0.25)');
  grad.addColorStop(1, 'rgba(120, 130, 150, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCornKernelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e5a823';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 18) {
    for (let x = 0; x < 256; x += 16) {
      const shade = Math.floor(Math.random() * 25);
      ctx.fillStyle = `rgb(${238 + (shade % 15)}, ${186 + shade}, ${40 + (shade % 20)})`;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, y + 1.5, 13, 15, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 245, 190, 0.35)';
      ctx.fillRect(x + 4, y + 3, 6, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
