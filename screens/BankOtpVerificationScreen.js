import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import React, { useContext, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import Toast from 'react-native-toast-message'
import Spinner from 'react-native-loading-spinner-overlay'
import { useNavigation, useRoute } from '@react-navigation/native'
import HeaderTab from '../components/HeaderTab'
import FormInput from '../components/FormInput'
import IconButton from '../components/IconButton'
import Icon from '../components/Icon'
import { AuthContext } from '../context/AuthContext'
import { BASE_URL } from '../utils/config'

const RESEND_SECONDS = 60

const BankOtpVerificationScreen = () => {
  const navigation = useNavigation()
  const route = useRoute()
  const { userToken } = useContext(AuthContext)
  const { mandate_reference } = route.params || {}

  const [otp, setOtp] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS)
  const intervalRef = useRef(null)

  useEffect(() => {
    startResendTimer()
    return () => clearInterval(intervalRef.current)
  }, [])

  const startResendTimer = () => {
    setResendTimer(RESEND_SECONDS)
    clearInterval(intervalRef.current)
    intervalRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const notification = (message, type = 'error') => {
    Toast.show({
      type: type,
      text1: message,
      position: 'top',
    })
  }

  const maskedReference = mandate_reference
    ? mandate_reference.length > 6
      ? `${mandate_reference.slice(0, 3)}****${mandate_reference.slice(-3)}`
      : mandate_reference
    : ''

  const verifyOtp = () => {
    if (!mandate_reference) {
      return notification('Mandate reference is missing')
    }
    if (!otp || otp.length < 4) {
      return notification('Please enter a valid OTP')
    }

    setIsVerifying(true)
    axios.post(`${BASE_URL}/verify-mandate-otp`, {
      mandate_reference: mandate_reference,
      otp: otp,
    }, {
      headers: { Authorization: `Bearer ${userToken}` },
    }).then((response) => {
      setIsVerifying(false)
      notification(response.data.message ?? 'OTP verified successfully', 'success')
      navigation.goBack()
    }).catch((error) => {
      setIsVerifying(false)
      notification(error.response?.data?.message ?? 'Failed to verify OTP')
    })
  }

  const resendOtp = () => {
    if (!mandate_reference || resendTimer > 0) return

    setIsResending(true)
    axios.post(`${BASE_URL}/resend-mandate-otp`, {
      reference: mandate_reference,
    }, {
      headers: { Authorization: `Bearer ${userToken}` },
    }).then((response) => {
      setIsResending(false)
      notification(response.data.message ?? 'OTP resent successfully', 'success')
      startResendTimer()
    }).catch((error) => {
      setIsResending(false)
      notification(error.response?.data?.message ?? 'Failed to resend OTP')
    })
  }

  return (
    <>
      <HeaderTab title="Verify OTP" />
      <SafeAreaView style={{ backgroundColor: '#fff', flex: 1 }}>
        <Spinner visible={isVerifying} textContent={'Verifying...'} textStyle={{ color: '#FFF' }} />
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.container}>

            <View style={styles.iconWrap}>
              <View style={styles.iconCircle}>
                <Icon name="shield" type="font-awesome" size={32} color="#2563eb" />
              </View>
            </View>

            <Text style={styles.title}>Bank Mandate Verification</Text>
            <Text style={styles.subtitle}>
              Enter the One Time Pin (OTP) sent to your registered phone number to verify your bank mandate.
            </Text>

            <FormInput
              placeholder="Enter OTP"
              label="One Time Pin (OTP)"
              value={otp}
              iconType="font-awesome"
              iconName="lock"
              inputlength={6}
              keyboardType="numeric"
              onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, ''))}
            />

            <View style={styles.buttonStyle}>
              <IconButton icon="check-circle" name="Verify OTP" onPress={verifyOtp} />
            </View>

            <View style={styles.resendRow}>
              <Text style={styles.resendLabel}>Didn't receive the code?</Text>
              <TouchableOpacity
                disabled={resendTimer > 0 || isResending}
                onPress={resendOtp}
                activeOpacity={0.7}
              >
                <Text style={[styles.resendAction, (resendTimer > 0 || isResending) && styles.resendActionDisabled]}>
                  {isResending ? 'Resending...' : resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : 'Resend OTP'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 40 }} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  )
}

export default BankOtpVerificationScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  iconWrap: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 16,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 10,
    paddingHorizontal: 10,
    lineHeight: 20,
  },
  buttonStyle: {
    marginTop: 25,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
  },
  resendLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  resendAction: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563eb',
  },
  resendActionDisabled: {
    color: '#9ca3af',
  },
})
