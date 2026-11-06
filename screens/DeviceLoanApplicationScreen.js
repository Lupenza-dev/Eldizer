import React, {
  useContext,
  useEffect,
  useState,
  useMemo,
} from "react";
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  Dimensions,
  ScrollView,
  Image,
} from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import AntDesign from "@expo/vector-icons/AntDesign";
import Spinner from "react-native-loading-spinner-overlay";
import Toast from "react-native-toast-message";
import axios from "axios";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import HeaderTab from "../components/HeaderTab";
import Footer from "../components/Footer";
import NewForm from "../components/NewForm";
import IconButton from "../components/IconButton";
import { AuthContext } from "../context/AuthContext";
import { BASE_URL } from "../utils/config";
import { useLanguage } from "../utils/LanguageContext";

const SCREEN_WIDTH = Dimensions.get("window").width;

const DeviceLoanApplicationScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { t } = useLanguage();
  const { userToken, customer } = useContext(AuthContext);
  const queryClient = useQueryClient();

  const { deviceData } = route.params;

  const price = parseFloat(deviceData.price) || 0;
  const initialDepositAmount = parseFloat(deviceData.initial_deposit) || 0;
  const requestAmount = price;
  const plan = deviceData.plan;
  const installment = plan ? requestAmount / plan : 0;
  const images = Array.isArray(deviceData.images) ? deviceData.images : [deviceData.images];

  // ------------------ STATE ------------------
  const [activeSlide, setActiveSlide] = useState(0);

  const [agents, setAgents] = useState([]);
  const [agentValue, setAgentValue] = useState(1);
  const [banks] = useState([
    { label: "CRDB", value: "CRDB" },
    { label: "NMB", value: "NMB" },
  ]);
  const [bankId, setBankId] = useState(null);
  const [accountNumber, setAccountNumber] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  // ------------------ API CALLS ------------------
  const getAgents = async () => {
    try {
      setIsLoading(true);
      const { data } = await axios.get(`${BASE_URL}/get-agents`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      setAgents(data.data);
    } catch (error) {
      console.log(error.response?.data);
    } finally {
      setIsLoading(false);
    }
  };

  // ------------------ MUTATION (loanApplication) ------------------
  const loanApplicationMutation = useMutation({
    mutationFn: async () => {
      if (!agentValue && customer?.customer_type === 1)
        return Toast.show({ type: "error", text1: "Please select Agent" });
      if (!bankId)
        return Toast.show({ type: "error", text1: "Please select Bank" });
      if (!accountNumber)
        return Toast.show({ type: "error", text1: "Please enter Account number" });

      const { data } = await axios.post(
        `${BASE_URL}/loan-application`,
        {
          amount: requestAmount,
          plan: deviceData.plan ?? 1,
          agent_id: agentValue,
          bank_name: bankId,
          account_number: accountNumber,
          loan_type: 2,
          device_id: deviceData.id ?? null,
          initial_deposit: initialDepositAmount,
        },
        { headers: { Authorization: `Bearer ${userToken}` } }
      );
      return data;
    },

    onSuccess: (data) => {
      Toast.show({ type: "success", text1: data.message, position: "top" });
      queryClient.invalidateQueries(["loans"]);
      navigation.navigate("LoanScreen");
    },

    onError: (error) => {
      const message =
        error.response?.data?.errors || error.message || "Application failed";
      Toast.show({ type: "error", text1: message, position: "top" });
    },
  });

  // ------------------ EFFECTS ------------------
  useEffect(() => {
    getAgents();
  }, [userToken]);

  // ------------------ HELPERS ------------------
  const dropdownData = useMemo(
    () =>
      agents
        .filter((a) => a.id != null && a.name != null)
        .map((a) => ({ label: a.name, value: a.id.toString() })),
    [agents]
  );

  const onSlideScrollEnd = (e) => {
    const slide = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (slide !== activeSlide) setActiveSlide(slide);
  };

  // ------------------ RENDER ------------------
  return (
    <>
      <HeaderTab title={t("device_loan_application")} />
      <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
        <Spinner
          visible={isLoading || loanApplicationMutation.isPending}
          textContent="Loading..."
          textStyle={{ color: "#FFF" }}
        />

        <ScrollView contentContainerStyle={styles.scrollViewContent}>
          <View style={styles.container}>
            {/* ---- IMAGE SLIDER ---- */}
            <View style={styles.sliderWrapper}>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={onSlideScrollEnd}
              >
                {images.map((uri, index) => (
                  <View key={index} style={styles.sliderSlide}>
                    <Image source={{ uri }} style={styles.sliderImage} />
                  </View>
                ))}
              </ScrollView>

              {images.length > 1 && (
                <View style={styles.dotsContainer}>
                  {images.map((_, index) => (
                    <View
                      key={index}
                      style={[styles.dot, activeSlide === index && styles.dotActive]}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* ---- DEVICE INFO ---- */}
            <View style={styles.middleView}>
              <Text style={styles.deviceName}>{deviceData.name}</Text>
              <Text style={styles.deviceDescription}>
                {deviceData.description || t("no_description")}
              </Text>

              <View style={styles.separator} />

              <DetailRow
                label={t("total_amount")}
                value={`${price.toLocaleString()} TZS`}
              />
              <DetailRow
                label={t("initial_deposit")}
                value={`${initialDepositAmount.toLocaleString()} TZS`}
              />
              <DetailRow label={t("plan")} value={`${plan} ${t("month")}`} />
              <DetailRow
                label={t("installment")}
                value={`${installment.toLocaleString()} TZS`}
              />
            </View>

            {/* ---- AGENT / BANK / ACCOUNT ---- */}
            <View style={{ margin: 10 }}>
              {customer?.customer_type === 1 && (
                <>
                  <Text style={styles.sectionHeader}>{t("college_agent")}</Text>
                  <Dropdown
                    style={styles.dropdown}
                    data={dropdownData}
                    search
                    labelField="label"
                    valueField="value"
                    placeholder={t("select_agent")}
                    searchPlaceholder="Search..."
                    value={agentValue}
                    onChange={(item) => setAgentValue(item.value)}
                    renderRightIcon={() => (
                      <AntDesign color="black" name="down" size={12} />
                    )}
                  />
                </>
              )}

              <Dropdown
                style={styles.dropdown}
                data={banks}
                search
                labelField="label"
                valueField="value"
                placeholder={t("bank_name")}
                searchPlaceholder="Search..."
                value={bankId}
                onChange={(item) => setBankId(item.value)}
                renderRightIcon={() => (
                  <AntDesign color="black" name="down" size={12} />
                )}
              />

              <View style={{ marginTop: 20 }}>
                <NewForm
                  label={t("enter_account_number")}
                  icon_name="idcard"
                  icon_type="antdesign"
                  value={accountNumber}
                  onChangeText={(text) => setAccountNumber(text)}
                />
              </View>
            </View>

            {/* ---- SUBMIT BUTTON ---- */}
            <View style={{ paddingHorizontal: 10 }}>
              <IconButton
                icon="arrow-circle-right"
                name={t("confirm_loan_application")}
                onPress={() => loanApplicationMutation.mutate()}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      <Footer />
    </>
  );
};

// ------------------ SUB COMPONENTS ------------------
const DetailRow = ({ label, value }) => (
  <View style={styles.subMiddleView}>
    <Text style={styles.leftSubMiddleText}>{label}</Text>
    <Text style={styles.leftSubtitle}>{value}</Text>
  </View>
);

// ------------------ STYLES ------------------
const styles = StyleSheet.create({
  scrollViewContent: { flexGrow: 1 },
  container: { flex: 1 },
  sliderWrapper: {
    width: SCREEN_WIDTH,
    height: 240,
    backgroundColor: "#f8fafc",
  },
  sliderSlide: {
    width: SCREEN_WIDTH,
    height: 240,
    justifyContent: "center",
    alignItems: "center",
  },
  sliderImage: {
    width: SCREEN_WIDTH * 0.8,
    height: 200,
    resizeMode: "contain",
  },
  dotsContainer: {
    position: "absolute",
    bottom: 10,
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#d1d5db",
    marginHorizontal: 4,
  },
  dotActive: {
    backgroundColor: "#272F3B",
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  middleView: {
    backgroundColor: "#fff",
    borderWidth: 0.3,
    marginHorizontal: 10,
    marginTop: 10,
    padding: 12,
    borderRadius: 10,
    borderColor: "grey",
  },
  deviceName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },
  deviceDescription: {
    fontSize: 13,
    fontWeight: "400",
    color: "#6b7280",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 8,
  },
  separator: {
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    marginBottom: 6,
  },
  subMiddleView: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  leftSubMiddleText: { fontSize: 13, fontWeight: "500", color: "#000" },
  leftSubtitle: { fontSize: 11, fontWeight: "400" },
  sectionHeader: {
    marginTop: 10,
    marginLeft: 10,
    fontSize: 16,
    fontWeight: "bold",
    color: "#272F3B",
  },
  dropdown: {
    height: 50,
    borderWidth: 1,
    borderColor: "#272F3B",
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
});

export default DeviceLoanApplicationScreen;
