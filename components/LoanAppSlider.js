import React, { useState } from 'react';
import Slider from '@react-native-community/slider';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLanguage } from '../utils/LanguageContext';

export const MIN_LOAN_AMOUNT = 40000;
const STEP = 10000;

const LoanAppSlider = ({ maxAmount, onApply }) => {
  const max = Math.max(MIN_LOAN_AMOUNT, Number(maxAmount) || MIN_LOAN_AMOUNT);
  const [value, setValue] = useState(MIN_LOAN_AMOUNT);
  const { t } = useLanguage();

  return (
    <>
      <View style={styles.container}>
        <View style={styles.subContainer}>
          <View style={styles.upperContainer}>
            <Text style={styles.uppertextHeader}>{t('fast_loan')}</Text>
            <Text style={styles.upperSubText}>{t('from')} {MIN_LOAN_AMOUNT.toLocaleString()} - {max.toLocaleString()}</Text>
          </View>
          <View style={styles.loanValue}>
            <Text style={styles.loanText}>{value.toLocaleString()}</Text>
          </View>

        </View>

        <View style={styles.sliderWrap}>
          {/* Uncontrolled: parent remounts via `key` when the partner changes */}
          <Slider
            style={styles.slider}
            value={MIN_LOAN_AMOUNT}
            onValueChange={(v) => setValue(Math.min(max, Math.round(v / STEP) * STEP))}
            minimumValue={MIN_LOAN_AMOUNT}
            maximumValue={max}
            step={STEP}
            tapToSeek
            disabled={max <= MIN_LOAN_AMOUNT}
            minimumTrackTintColor="#272F3B"
            maximumTrackTintColor="#d1d5db"
            thumbTintColor="#272F3B"
          />
        </View>
      </View>
      <TouchableOpacity activeOpacity={0.9} style={styles.buttonStyle} onPress={() => onApply(value)}>
        <Text style={styles.buttonText}>{t('apply_loan')}  {value.toLocaleString()}</Text>
      </TouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  sliderWrap: {
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  container: {
    borderWidth: 2,
    borderColor: "#272F3B",
    justifyContent: 'space-between',
    alignItems: 'stretch',
    margin: 10,
    // padding: 4,
    borderRadius: 10

  },
  upperContainer: {
    backgroundColor: "#272F3B",
    paddingVertical: 16,
    paddingLeft: 10,
  },
  uppertextHeader: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '600',
  },
  upperSubText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '500',
  },
  buttonStyle: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 50,
    backgroundColor: '#272F3B',
    borderRadius: 10,
    margin: 10,
  },
  buttonText: {
    fontSize: 15,
    color: '#fff',
    fontWeight: '500',
  },
  subContainer: {
    backgroundColor: "#272F3B",
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  loanValue: {
    justifyContent: 'center',
    paddingRight: 10,
  },
  loanText: {
    color: 'white',
    fontSize: 22,
    fontWeight: '600'
  }
})

export default LoanAppSlider;
