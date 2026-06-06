import React, { useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { StackNavigationProp } from "@react-navigation/stack";
import type { RouteProp } from "@react-navigation/native";
import { authService } from "../services/auth.service";
import { colors } from "../../../shared/theme";
import type { RootStackParamList } from "../../../navigation/RootNavigator";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "VerifyEmail">;
  route: RouteProp<RootStackParamList, "VerifyEmail">;
};

export function VerifyEmailScreen({ route, navigation }: Props) {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const token = route.params?.token;

  useFocusEffect(
    React.useCallback(() => {
      const verifyEmail = async () => {
        if (!token) {
          setStatus("error");
          setMessage("Token de vérification manquant");
          return;
        }

        try {
          const response = await authService.verifyEmail(token);
          setStatus("success");
          setMessage(response.message);

          setTimeout(() => {
            navigation.navigate("Login");
          }, 3000);
        } catch (error) {
          setStatus("error");
          setMessage(
            error instanceof Error ? error.message : "Erreur lors de la vérification"
          );
        }
      };

      verifyEmail();
    }, [token, navigation])
  );

  return (
    <View style={styles.container}>
      {status === "loading" && (
        <>
          <ActivityIndicator size="large" color={colors.primary[600]} />
          <Text style={styles.loadingText}>Vérification de votre email...</Text>
        </>
      )}

      {status === "success" && (
        <>
          <Text style={styles.successTitle}>Email vérifié!</Text>
          <Text style={styles.message}>{message}</Text>
          <Text style={styles.redirectText}>Redirection en cours...</Text>
        </>
      )}

      {status === "error" && (
        <>
          <Text style={styles.errorTitle}>Erreur de vérification</Text>
          <Text style={styles.message}>{message}</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate("Login")}
          >
            <Text style={styles.buttonText}>Retour à la connexion</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: colors.white,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: colors.gray[600],
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.success,
    marginBottom: 10,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.danger,
    marginBottom: 10,
  },
  message: {
    fontSize: 14,
    textAlign: "center",
    color: colors.gray[700],
    marginVertical: 10,
  },
  redirectText: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 10,
  },
  button: {
    marginTop: 20,
    paddingHorizontal: 30,
    paddingVertical: 12,
    backgroundColor: colors.primary[600],
    borderRadius: 8,
  },
  buttonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
});
