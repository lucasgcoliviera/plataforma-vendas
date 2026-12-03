import Script from "next/script";

type Ids = { fbPixelId?: string | null; gaMeasurementId?: string | null; tiktokPixelId?: string | null };
type Ev = { name: "ViewContent" | "InitiateCheckout" | "Purchase"; value?: number; id?: string };

// Os IDs já são validados no cadastro (só letras/números), então podem ir no script com segurança.
export function Pixels({ ids, event }: { ids: Ids; event: Ev }) {
  const value = event.value !== undefined ? `, {value: ${event.value.toFixed(2)}, currency: "BRL"}` : "";
  const gaEvent = { ViewContent: "view_item", InitiateCheckout: "begin_checkout", Purchase: "purchase" }[event.name];
  const ttEvent = { ViewContent: "ViewContent", InitiateCheckout: "InitiateCheckout", Purchase: "CompletePayment" }[event.name];
  const safe = (s?: string | null) => (s && /^[A-Za-z0-9-]+$/.test(s) ? s : null);
  const fb = safe(ids.fbPixelId), ga = safe(ids.gaMeasurementId), tt = safe(ids.tiktokPixelId);
  return (
    <>
      {fb && (
        <Script id="fb-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${fb}');fbq('track','PageView');fbq('track','${event.name}'${value});`}</Script>
      )}
      {ga && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');gtag('event','${gaEvent}'${value ? `, {value: ${event.value!.toFixed(2)}, currency: "BRL"${event.id ? `, transaction_id: "${event.id.replace(/[^a-z0-9]/gi, "")}"` : ""}}` : ""});`}</Script>
        </>
      )}
      {tt && (
        <Script id="tt-pixel" strategy="afterInteractive">{`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=n;var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=n+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${tt}');ttq.page();ttq.track('${ttEvent}'${value});}(window,document,'ttq');`}</Script>
      )}
    </>
  );
}
