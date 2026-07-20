import Splash from "@/components/Splash";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import WorkShowcase from "@/components/WorkShowcase";
import OffersJourney from "@/components/OffersJourney";
import ClientOrbit from "@/components/ClientOrbit";
import GroundControl from "@/components/GroundControl";

export default function Home() {
  return (
    <main className="flex-1">
      <Splash />
      <Nav />
      <Hero />

      {/* Everything after the hero rides OVER it as it shrinks and blurs away */}
      <div className="relative z-10 bg-background">
      <WorkShowcase />
      <OffersJourney />
      <ClientOrbit />
      <GroundControl />

      <footer className="mx-auto w-full max-w-6xl px-6 py-10 border-t border-border text-sm text-faint">
        © {new Date().getFullYear()} Himanshu Sharma
      </footer>
      </div>
    </main>
  );
}
