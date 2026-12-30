package com.vigor.app;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private OnBackPressedCallback vigorBackCallback;
    private boolean backEvalInFlight = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        vigorBackCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (isFinishing() || isDestroyed() || backEvalInFlight) {
                    return;
                }
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView == null) {
                    dispatchDefaultBack();
                    return;
                }
                backEvalInFlight = true;
                webView.evaluateJavascript(
                    "(function(){ try { return typeof window.__vigorHandleAndroidBack === 'function' ? window.__vigorHandleAndroidBack() : 'exit'; } catch (e) { return 'exit'; } })()",
                    result -> {
                        backEvalInFlight = false;
                        if (isFinishing() || isDestroyed()) {
                            return;
                        }
                        if (!"\"handled\"".equals(result)) {
                            dispatchDefaultBack();
                        }
                    }
                );
            }
        };
        getOnBackPressedDispatcher().addCallback(this, vigorBackCallback);
    }

    private void dispatchDefaultBack() {
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) {
                return;
            }
            if (vigorBackCallback != null) {
                vigorBackCallback.setEnabled(false);
            }
            try {
                getOnBackPressedDispatcher().onBackPressed();
            } finally {
                if (vigorBackCallback != null && !isFinishing() && !isDestroyed()) {
                    vigorBackCallback.setEnabled(true);
                }
            }
        });
    }
}
