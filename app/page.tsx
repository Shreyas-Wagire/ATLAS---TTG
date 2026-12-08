import FileUpload from './components/FileUpload.jsx'

export default function Home() {
  return (
    <main className="min-h-screen relative overflow-x-clip" style={{ background: 'linear-gradient(180deg, #0076B5 0%, #0076B5 18%, #BFE7FF 36%, #EAF6FF 46%, #FDFDFE 58%, #FDFDFE 100%)' }}>
      {/* Quiet ambient light keeps the workspace feeling open. */}
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
        <div style={{
          position: 'absolute', top: '-10%', right: '-5%',
          width: '700px', height: '700px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,159,255,0.07) 0%, transparent 70%)',
          filter: 'blur(110px)',
        }} />
        <div style={{
          position: 'absolute', bottom: '-10%', left: '-5%',
          width: '600px', height: '600px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,159,255,0.035) 0%, transparent 70%)',
          filter: 'blur(110px)',
        }} />
      </div>

      <div className="relative z-10">
        <FileUpload />
      </div>
    </main>
  );
}
