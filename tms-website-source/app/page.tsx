import { Providers } from '@/components/Providers';
import { Stage } from '@/components/Stage';
import { Nav } from '@/components/ui/Nav';
import { Loader } from '@/components/ui/Loader';
import { Cursor } from '@/components/ui/Cursor';
import { LoomPanel } from '@/components/ui/LoomPanel';
import { Hero } from '@/components/sections/Hero';
import { BoxSteps } from '@/components/sections/BoxSteps';
import { HowItWorks } from '@/components/sections/HowItWorks';
import { Explore } from '@/components/sections/Explore';
import { Dashboard } from '@/components/sections/Dashboard';
import { TileExplainer } from '@/components/sections/TileExplainer';
import { Benefits } from '@/components/sections/Benefits';
import { Overview } from '@/components/sections/Overview';
import { Languages } from '@/components/sections/Languages';
import { Features } from '@/components/sections/Features';
import { Contact } from '@/components/sections/Contact';

/** Section order = the camera's route through the shed (see lib/cameraPaths.ts). */
export default function Page() {
  return (
    <>
      <Providers />
      <Loader />
      <Stage />
      <Nav />
      <main className="pointer-events-none relative z-10">
        <Hero />
        <BoxSteps />
        <HowItWorks />
        <Explore />
        <Dashboard />
        <TileExplainer />
        <Benefits />
        <Overview />
        <Languages />
        <Features />
        <Contact />
      </main>
      <LoomPanel />
      <Cursor />
    </>
  );
}
