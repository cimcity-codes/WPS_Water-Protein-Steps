package io.github.cimcitycodes.wps;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Shows the tracker and nothing else: navigation away from it is blocked. */
public class MainActivity extends Activity {
    private static final String HOME = "https://cimcity-codes.github.io/WPS_Water-Protein-Steps/";
    private static final int PICK_PHOTO = 1;
    private WebView web;
    private ValueCallback<Uri[]> photoCallback;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith(HOME);
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                // Hide the outside link in the app version.
                v.evaluateJavascript("(function(){var c=document.createElement('style');"
                        + "c.textContent='#t_symptom{display:none!important}';"
                        + "document.head.appendChild(c)})()", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (photoCallback != null) photoCallback.onReceiveValue(null);
                photoCallback = cb;
                try {
                    startActivityForResult(p.createIntent(), PICK_PHOTO);
                } catch (Exception e) {
                    photoCallback = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(HOME);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request == PICK_PHOTO && photoCallback != null) {
            photoCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            photoCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
