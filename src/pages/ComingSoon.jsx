import { Link, useLocation } from 'react-router-dom';
import Mascot from '../components/Mascot.jsx';

// Stand-in for pages that are built in the next steps, so every button goes somewhere.
export default function ComingSoon({ title }) {
  const { pathname } = useLocation();
  return (
    <main className="mx-auto max-w-page px-4 py-10">
      <div className="toy-box dots mx-auto flex max-w-2xl flex-col items-center gap-3 bg-yellow p-6 text-center sm:flex-row sm:text-left">
        <Mascot name="duo_sleep" alt="Bully and Barry taking a nap" color="#b9a2ff" className="h-36 w-36 shrink-0" />
        <div>
          <p className="chip">{pathname}</p>
          <h1 className="mt-2 font-display text-4xl leading-none tracking-wide">{title}</h1>
          <p className="mt-2 font-medium">Bully and Barry are still building this room of the shop. It comes in the next step.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Link to="/" className="btn-coral">Back to the toys</Link>
            <Link to="/sitemap" className="btn-white">Every page</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
