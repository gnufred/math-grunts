import { CanvasTexture, SRGBColorSpace } from 'three';

export function trackLabelTexture(text: string, width: number, accent: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  const height = 192;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Track signs require a 2D canvas texture.');
  context.beginPath();
  context.roundRect(6, 6, width - 12, height - 12, 16);
  context.fillStyle = '#231e1a';
  context.fill();
  context.lineWidth = 8;
  context.strokeStyle = accent;
  context.stroke();
  context.fillStyle = '#fff2d6';
  context.font = 'bold 120px monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, width / 2, height / 2 + 1, width - 34);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
