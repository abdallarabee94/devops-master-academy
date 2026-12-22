import { View } from 'react-native';
import { WebView } from 'react-native-webview';

/** YouTube asks apps to say who they are through the page address: https://<application id>. */
const APP = 'https://com.abdalla.devopsacademy';
const page = (id: string, start: number) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin">
<style>html,body,#p{margin:0;height:100%;width:100%;background:#000}</style></head><body><div id="p"></div><script>
const send=(m)=>window.ReactNativeWebView.postMessage(JSON.stringify(m));let pl,t;
function onYouTubeIframeAPIReady(){pl=new YT.Player('p',{width:'100%',height:'100%',videoId:${JSON.stringify(id)},playerVars:{playsinline:1,autoplay:1,start:${Math.max(0, Math.round(start))},origin:${JSON.stringify(APP)},widget_referrer:${JSON.stringify(APP)}},
events:{onStateChange:(e)=>{const on=e.data===1;send({k:'state',on});clearInterval(t);const time=()=>send({k:'time',s:pl.getCurrentTime(),d:pl.getDuration()});if(on)t=setInterval(time,10000);else if(e.data===2)time();if(e.data===0)send({k:'end'})},onError:(e)=>send({k:'error',c:e.data})}})}
const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>send({k:'error',c:'net'});document.body.appendChild(s);
</script></body></html>`;

export interface PlayerProps { id: string; start: number; onState: (on: boolean) => void; onTime: (s: number, d: number) => void; onEnd: () => void; onError: () => void }
export function Player({ id, start, onState, onTime, onEnd, onError }: PlayerProps) {
  return (
    <View style={{ aspectRatio: 16 / 9, backgroundColor: '#000' }}>
      <WebView source={{ html: page(id, start), baseUrl: APP }} originWhitelist={['*']} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} allowsFullscreenVideo
        // Links inside the player open in YouTube or the browser, not over the lesson.
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(r) => r.url.startsWith(APP) || r.url === 'about:blank' || r.isTopFrame === false || r.url.includes('/embed/')}
        onError={onError}
        onMessage={(e) => {
          let m: { k: string; on?: boolean; s?: number; d?: number };
          try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
          if (m.k === 'state') onState(!!m.on);
          else if (m.k === 'time' && Number.isFinite(m.s)) onTime(m.s!, m.d ?? 0);
          else if (m.k === 'end') { onState(false); onEnd(); } else if (m.k === 'error') onError();
        }} />
    </View>
  );
}
