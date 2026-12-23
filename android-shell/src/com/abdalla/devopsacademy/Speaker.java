package com.abdalla.devopsacademy;

import android.content.Context;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** The phone's own Text-to-speech, in Arabic. Every question gets exactly one answer, whatever the voice does. */
final class Speaker {
    interface Answer { void answer(int id, Object value, String error); }
    private final Answer out;
    private final Set<Integer> open = new HashSet<Integer>(); // texts that are being said
    private List<Integer> early = new ArrayList<Integer>();   // asked before the voice was ready; null afterwards
    private boolean works, failed;
    private final Context context;
    private TextToSpeech tts;

    Speaker(Context c, Answer out) {
        this.out = out;
        context = c;
        connect();
    }
    private void connect() {
        failed = false;
        // A phone with no voice at all says so before this line is over, so the answer may come first.
        synchronized (this) { // held, so that an answer from another thread finds the voice in its place
            tts = null;
            tts = new TextToSpeech(context, new TextToSpeech.OnInitListener() { @Override public void onInit(int status) { ready(status); } });
        }
    }

    private void ready(int status) {
        List<Integer> asked;
        synchronized (this) {
            failed = status != TextToSpeech.SUCCESS || tts == null;
            works = !failed && arabic();
            if (!failed) tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { end(id, true, null); }
                @Override public void onError(String id) { end(id, null, "voice-error"); }
                @Override public void onError(String id, int code) { end(id, null, "voice-error"); }
                @Override public void onStop(String id, boolean cut) { end(id, false, null); }
            });
            asked = early;
            early = null;
        }
        if (asked != null) for (int id : asked) out.answer(id, works ? "ok" : "none", null);
    }
    private boolean arabic() {
        for (Locale l : new Locale[] { new Locale("ar", "EG"), new Locale("ar") }) if (tts.isLanguageAvailable(l) >= TextToSpeech.LANG_AVAILABLE) return tts.setLanguage(l) >= TextToSpeech.LANG_AVAILABLE;
        return false;
    }
    private void end(String utterance, Object value, String error) {
        int id = Integer.parseInt(utterance);
        synchronized (this) { if (!open.remove(id)) return; }
        out.answer(id, value, error);
    }

    /** "ok" when an Arabic voice is there. One that was added a moment ago is noticed too. */
    void voice(int id) {
        synchronized (this) {
            if (early != null) { early.add(id); return; }
            if (!failed && !works && tts != null) works = arabic();
            if (failed) { early = new ArrayList<Integer>(); early.add(id); }
        }
        if (failed) { connect(); return; } // a voice app may have been added since
        out.answer(id, works ? "ok" : "none", null);
    }
    void speak(int id, String text, float rate) {
        synchronized (this) {
            if (works && tts != null) {
                open.add(id);
                tts.setSpeechRate(Math.max(0.5f, Math.min(2f, rate)));
                if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(id)) == TextToSpeech.SUCCESS) return;
                open.remove(id);
            }
        }
        out.answer(id, null, "voice-error");
    }
    /** Some voices never report that they were stopped, so the answer is given here. */
    void hush() {
        List<Integer> left;
        synchronized (this) {
            left = new ArrayList<Integer>(open);
            open.clear();
            if (tts != null) tts.stop();
        }
        for (int id : left) out.answer(id, false, null);
    }
    void close() { hush(); synchronized (this) { if (tts != null) tts.shutdown(); tts = null; works = false; } }
}
