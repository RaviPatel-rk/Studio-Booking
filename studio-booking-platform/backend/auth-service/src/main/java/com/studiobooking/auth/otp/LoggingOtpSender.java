package com.studiobooking.auth.otp;

import com.studiobooking.auth.util.Identifiers;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Placeholder sender: no SMS or email provider is connected yet.
 * The code itself is logged only when app.otp.log-code=true (development profile), never in production.
 */
@Component
public class LoggingOtpSender implements OtpSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingOtpSender.class);

    private final boolean logCode;

    public LoggingOtpSender(@Value("${app.otp.log-code:false}") boolean logCode) {
        this.logCode = logCode;
    }

    @Override
    public void send(String target, String code) {
        if (logCode) {
            log.info("DEV ONLY - OTP for {} is {}", target, code);
        } else {
            log.warn("OTP generated for {} but no SMS/email provider is configured, nothing was sent",
                    Identifiers.mask(target));
        }
    }
}
