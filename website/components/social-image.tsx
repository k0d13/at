import type { Name } from '@/lib/frameworks';
import { Icon, Wordmark } from './logo';

const ink = '#17181c';
// The same as in `global.css`, which images do not have
const backgrounds = { someone: '#ffc53d', everyone: '#5cc8ff' };

/** The picture shown with a link to a page of the docs. */
export function PageImage(props: { name: Name; title: string; description?: string }) {
  const { name, title, description } = props;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        width: '100%',
        height: '100%',
        padding: 72,
        color: ink,
        backgroundColor: backgrounds[name],
      }}
    >
      <div
        style={{ display: 'flex', position: 'absolute', right: -150, bottom: -170, opacity: 0.12 }}
      >
        <Icon name={name} width={640} height={640} />
      </div>
      <div style={{ display: 'flex' }}>
        <Wordmark name={name} height={88} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 960 }}>
        <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
          {title}
        </div>
        <div style={{ fontSize: 40, fontWeight: 500, lineHeight: 1.3 }}>{description}</div>
      </div>
    </div>
  );
}

/** The picture shown with a link to the home page. */
export function HomeImage() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        color: ink,
      }}
    >
      <div style={{ display: 'flex', flex: 1 }}>
        {(['someone', 'everyone'] as const).map((name) => (
          <div
            key={name}
            style={{
              display: 'flex',
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: backgrounds[name],
            }}
          >
            <Wordmark name={name} height={96} />
          </div>
        ))}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          padding: 48,
          fontSize: 48,
          fontWeight: 700,
          color: 'white',
          backgroundColor: ink,
        }}
      >
        Two Discord frameworks for TypeScript
      </div>
    </div>
  );
}
