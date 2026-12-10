import { ActivityIndicator, BackHandler, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Image } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import {
    BottomSheetBackdrop,
    BottomSheetModal,
    BottomSheetScrollView,
} from '@gorhom/bottom-sheet'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import axios from 'axios'
import LoanAppSlider, { MIN_LOAN_AMOUNT } from './LoanAppSlider'
import { useLanguage } from '../utils/LanguageContext'
import { AuthContext } from '../context/AuthContext'
import { BASE_URL } from '../utils/config'

const screenHeight = Dimensions.get('window').height;

// customer_type 2 = intern; everything else is treated as student (1)
const getPartnerMax = (partner, customerType) => {
    const raw = customerType === 2
        ? partner?.intern_max_cash_loan_amount
        : partner?.student_max_cash_loan_amount;
    const max = Number(raw);
    return Number.isFinite(max) ? max : 0;
};

const OurService = () => {
    const navigation = useNavigation();
    const { t } = useLanguage();
    const { userToken, customer } = useContext(AuthContext);
    const insets = useSafeAreaInsets();

    const sheetRef = useRef(null);
    const [visible, setVisible] = useState(false);
    const [partners, setPartners] = useState([]);
    const [partnersLoading, setPartnersLoading] = useState(false);
    const [partnersError, setPartnersError] = useState(false);
    const [selectedPartner, setSelectedPartner] = useState(null);

    const fetchPartners = async () => {
        setPartnersLoading(true);
        setPartnersError(false);
        try {
            const response = await axios.get(`${BASE_URL}/get-mandate-partners`, {
                headers: { Authorization: `Bearer ${userToken}` },
            });
            setPartners(Array.isArray(response.data?.data) ? response.data.data : []);
        } catch (error) {
            console.log(error.response?.data ?? error.message);
            setPartners([]);
            setPartnersError(true);
        } finally {
            setPartnersLoading(false);
        }
    };

    // Fetch fresh partners every time the sheet opens
    useEffect(() => {
        if (visible) {
            setSelectedPartner(null);
            fetchPartners();
        }
    }, [visible]);

    const openSheet = () => {
        setVisible(true);
        sheetRef.current?.present();
    };
    const closeSheet = () => sheetRef.current?.dismiss();

    // Android back: step 2 -> step 1, step 1 -> close
    useEffect(() => {
        if (!visible) return;
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            if (selectedPartner) setSelectedPartner(null);
            else closeSheet();
            return true;
        });
        return () => sub.remove();
    }, [visible, selectedPartner]);

    const renderBackdrop = useCallback(
        (props) => (
            <BottomSheetBackdrop
                {...props}
                appearsOnIndex={0}
                disappearsOnIndex={-1}
                pressBehavior="close"
            />
        ),
        []
    );

    const closeBottomSheetAndNavigate = (value) => {
        if (!selectedPartner) return;
        closeSheet();
        navigation.navigate('LoanApplicationScreen', {
            request_amount: value,
            plan_applied: 1,
            loan_type: 1,
            device_name: null,
            device_id: null,
            partner: {
                name: selectedPartner.name,
                abbreviation: selectedPartner.abbreviation,
                logo_url: selectedPartner.logo_url,
            },
        });
    };

    const renderPartnerList = () => {
        if (partnersLoading) {
            return <ActivityIndicator size="large" color="#272F3B" style={styles.stateBox} />;
        }
        if (partnersError) {
            return (
                <View style={styles.stateBox}>
                    <Text style={styles.stateText}>{t('partners_error')}</Text>
                    <TouchableOpacity style={styles.retryButton} onPress={fetchPartners}>
                        <Text style={styles.retryText}>{t('retry')}</Text>
                    </TouchableOpacity>
                </View>
            );
        }
        if (partners.length === 0) {
            return (
                <View style={styles.stateBox}>
                    <Text style={styles.stateText}>{t('no_partners')}</Text>
                </View>
            );
        }
        return (
            <View style={styles.partnerList}>
                {partners.map((partner, index) => {
                    const max = getPartnerMax(partner, customer?.customer_type);
                    const disabled = max < MIN_LOAN_AMOUNT;
                    return (
                        <TouchableOpacity
                            key={partner.abbreviation ?? index}
                            activeOpacity={0.7}
                            disabled={disabled}
                            onPress={() => setSelectedPartner(partner)}
                            style={[styles.partnerCard, disabled && styles.partnerCardDisabled]}
                        >
                            <PartnerLogo uri={partner.logo_url} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.partnerName}>{partner.name}</Text>
                                <Text style={styles.partnerSub}>
                                    {partner.abbreviation}
                                    {!disabled && `  ·  ${MIN_LOAN_AMOUNT.toLocaleString()} - ${max.toLocaleString()}`}
                                </Text>
                            </View>
                            {!disabled && <Text style={styles.chevron}>›</Text>}
                        </TouchableOpacity>
                    );
                })}
            </View>
        );
    };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.serviceContainer}
        activeOpacity={0.7}
        onPress={openSheet}
      >
        <View style={[styles.iconView, { backgroundColor: '#ecfdf5' }]}>
          <Image source={require('../assets/money.png')} style={styles.imageStyle} />
        </View>
        <Text style={styles.serviceText}>{t('money_loan')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.serviceContainer}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('DeviceScreen', { device_category: 1 })}
      >
        <View style={[styles.iconView, { backgroundColor: '#eff6ff' }]}>
          <Image source={require('../assets/phone.png')} style={styles.imageStyle} />
        </View>
        <Text style={styles.serviceText}>{t('phone_loan')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.serviceContainer}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('DeviceScreen', { device_category: 2 })}
      >
        <View style={[styles.iconView, { backgroundColor: '#fef3c7' }]}>
          <Image source={require('../assets/laptop.png')} style={styles.imageStyle} />
        </View>
        <Text style={styles.serviceText}>{t('laptop_loan')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.serviceContainer}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('EcowaterServiceScreen')}
      >
        <View style={[styles.iconView, { backgroundColor: '#fce7f3' }]}>
          <Image source={require('../assets/ecowater.png')} style={styles.imageStyle} />
        </View>
        <Text style={styles.serviceText}>EcoWater</Text>
      </TouchableOpacity>

      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        // Only the handle drags the sheet, so the slider gets horizontal drags
        enableContentPanningGesture={false}
        maxDynamicContentSize={screenHeight * 0.85}
        topInset={insets.top}
        backdropComponent={renderBackdrop}
        onDismiss={() => setVisible(false)}
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandle}
      >
        {/* Single scroll root so dynamic sizing measures the full content */}
        <BottomSheetScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          <View style={styles.sheetContent}>
            <Text style={styles.sheetTitle}>
              {selectedPartner ? t('money_loan') : t('select_partner')}
            </Text>
            <View style={styles.sheetDivider} />

            {selectedPartner ? (
              <>
                <View style={styles.selectedRow}>
                  <PartnerLogo uri={selectedPartner.logo_url} />
                  <Text style={[styles.partnerName, { flex: 1 }]}>{selectedPartner.name}</Text>
                  <TouchableOpacity onPress={() => setSelectedPartner(null)} hitSlop={10}>
                    <Text style={styles.changeText}>{t('change_partner')}</Text>
                  </TouchableOpacity>
                </View>
                <LoanAppSlider
                  key={selectedPartner.abbreviation}
                  maxAmount={getPartnerMax(selectedPartner, customer?.customer_type)}
                  onApply={closeBottomSheetAndNavigate}
                />
              </>
            ) : (
              renderPartnerList()
            )}
          </View>
        </BottomSheetScrollView>
      </BottomSheetModal>
    </View>
  )
}

const PartnerLogo = ({ uri }) => (
    <View style={styles.logoBox}>
        {uri ? <Image source={{ uri }} style={styles.logo} /> : null}
    </View>
);

export default OurService

const styles = StyleSheet.create({
    container:{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        gap: 10,
    },
    iconView:{
        paddingVertical: 12,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    serviceContainer:{
        flex: 1,
        backgroundColor: '#ffffff',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#f3f4f6',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 3,
    },
    serviceText:{
        textAlign: 'center',
        fontWeight: '600',
        fontSize: 12,
        color: '#111827',
        letterSpacing: 0.2,
    },
    imageStyle:{
        height: 36,
        width: 36,
        resizeMode: 'contain',
    },
    sheetBackground: {
        backgroundColor: '#fff',
        borderTopRightRadius: 24,
        borderTopLeftRadius: 24,
    },
    sheetHandle: {
        width: 44,
        height: 5,
        borderRadius: 3,
        backgroundColor: '#e5e7eb',
    },
    sheetContent: {
        marginHorizontal: 16,
    },
    sheetTitle: {
        textAlign: 'center',
        paddingVertical: 8,
        fontSize: 20,
        fontWeight: '700',
        color: '#111827',
    },
    sheetDivider: {
        height: 1,
        backgroundColor: '#f3f4f6',
        marginVertical: 8,
    },
    partnerList: {
        gap: 10,
    },
    partnerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        backgroundColor: '#fff',
    },
    partnerCardDisabled: {
        opacity: 0.45,
    },
    logoBox: {
        width: 44,
        height: 44,
        borderRadius: 10,
        backgroundColor: '#f3f4f6',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    logo: {
        width: 40,
        height: 40,
        resizeMode: 'contain',
    },
    partnerName: {
        fontSize: 15,
        fontWeight: '600',
        color: '#111827',
    },
    partnerSub: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
    chevron: {
        fontSize: 24,
        color: '#9ca3af',
    },
    selectedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginHorizontal: 10,
        marginTop: 4,
    },
    changeText: {
        color: '#2563eb',
        fontWeight: '600',
        fontSize: 13,
    },
    stateBox: {
        paddingVertical: 32,
        alignItems: 'center',
    },
    stateText: {
        color: '#6b7280',
        fontSize: 14,
        textAlign: 'center',
    },
    retryButton: {
        marginTop: 12,
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 8,
        backgroundColor: '#272F3B',
    },
    retryText: {
        color: '#fff',
        fontWeight: '600',
    },
})
