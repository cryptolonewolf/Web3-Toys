import Conveyor from '../components/Conveyor.jsx';
import { Hero, DailyQuest } from '../components/Hero.jsx';
import ToyBoard from '../components/ToyBoard.jsx';
import SidePanels from '../components/SidePanels.jsx';
import { HowItWorks, ShopFronts, PathsRow, JoinTiles, ProStrip, Faq } from '../components/LowerRows.jsx';

export default function Home() {
  return (
    <>
      <Conveyor />
      <main className="mx-auto max-w-page px-4 pt-2 sm:pt-3">
        <div className="grid gap-2 sm:gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Hero />
          <DailyQuest />
        </div>
        <div className="mt-2 grid gap-4 sm:mt-3 lg:grid-cols-[minmax(0,1fr)_280px] 2xl:grid-cols-[minmax(0,1fr)_300px]">
          <ToyBoard />
          <SidePanels />
        </div>
        <HowItWorks />
        <ShopFronts />
        <PathsRow />
        <JoinTiles />
        <ProStrip />
        <Faq />
      </main>
    </>
  );
}
