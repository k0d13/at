import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'takumi-js/response';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default async function AppleIcon() {
  const icon = await readFile(join(process.cwd(), 'app/icon.svg'), 'base64');

  return new ImageResponse(
    // iOS rounds the corners itself, and shows see-through ones as black
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        backgroundImage: 'linear-gradient(90deg, #ffc53d 50%, #5cc8ff 50%)',
      }}
    >
      <img src={`data:image/svg+xml;base64,${icon}`} width={180} height={180} alt="" />
    </div>,
    { ...size, format: 'png' },
  );
}
