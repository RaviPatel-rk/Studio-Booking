package com.studiobooking.auth.otp;

/** Delivers a one-time code. Replace with an SMS/email provider when notifications are built. */
public interface OtpSender {

    void send(String target, String code);
}
