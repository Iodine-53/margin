export const fonts = {
  display: 'Fraunces_600SemiBold',
  displayMedium: 'Fraunces_500Medium',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
};

/** Letter-spaced micro label used above sections and inside cards. */
export const microLabel = {
  fontFamily: fonts.sansSemiBold,
  fontSize: 10.5,
  letterSpacing: 1.1,
  textTransform: 'uppercase' as const,
};
