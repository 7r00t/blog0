import QRCode from "qrcode";
import { getSupportConfig } from "@/lib/support-server";
import { mpesaConfig } from "@/lib/mpesa";
import { SupportWidget } from "./support-widget";

// Server part: loads Admin → Support settings and renders the BTC QR as SVG.
export async function SupportBox({ noun }: { noun: "writeup" | "article" }) {
    const config = await getSupportConfig();
    if (!config.enabled) return null;

    // M-Pesa needs real credentials in production (dev simulates payments).
    const mpesaAvailable = config.mpesaEnabled && (mpesaConfig().configured || process.env.NODE_ENV !== "production");
    const hasAnyMethod = config.coffeeUrl || config.paypalUrl || mpesaAvailable || config.btcAddress;
    if (!hasAnyMethod) return null;

    const btcQrSvg = config.btcAddress
        ? await QRCode.toString(`bitcoin:${config.btcAddress}`, { type: "svg", margin: 1, color: { dark: "#000000", light: "#ffffff" } })
        : null;

    return (
        <SupportWidget
            noun={noun}
            heading={config.heading}
            message={config.message}
            coffeeUrl={config.coffeeUrl}
            paypalUrl={config.paypalUrl}
            mpesa={mpesaAvailable}
            presetAmounts={config.presetAmounts}
            btcAddress={config.btcAddress}
            btcQrSvg={btcQrSvg}
        />
    );
}
