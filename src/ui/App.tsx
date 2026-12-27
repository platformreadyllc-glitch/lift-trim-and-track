import { canProcessVideo } from "../media/browserSupport";
import { PixelTestPage } from "./PixelTestPage";

export function App() {
  return canProcessVideo() ? <PixelTestPage /> : <UnsupportedBrowser />;
}

function UnsupportedBrowser() {
  return (
    <main className="min-h-dvh bg-neutral-950 p-6 text-neutral-50">
      <h1 className="font-semibold text-2xl">Lift Trim and Track</h1>
      <p role="alert" className="mt-2">
        This browser can't process video. Open this page in Chrome instead.
      </p>
    </main>
  );
}
