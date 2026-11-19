import { useState } from "react"
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"
import { errorMessage, isUnauthenticated } from "@autocare/core-logic"
import { useSession } from "@/session/SessionProvider"
import { API_BASE_URL } from "@/config/env"
import { colors } from "@/theme/colors"

/**
 * Staff sign-in. Online it uses the same /auth endpoints and session cookie as the desktop app;
 * when the server is unreachable it checks the password cached from an earlier online sign-in.
 */
export function LoginScreen() {
  const { signIn } = useSession()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!email.trim() || !password) {
      setError("Enter your email and password.")
      return
    }
    setLoading(true)
    setError("")
    try {
      await signIn(email, password)
    } catch (err) {
      setError(isUnauthenticated(err) ? "Invalid email or password." : errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.card}>
        <Text style={styles.title}>AutoCare</Text>
        <Text style={styles.subtitle}>Sign in with your staff account.</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.secondary}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.secondary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          onSubmitEditing={() => void submit()}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.6 }]}
          onPress={() => void submit()}
          disabled={loading}
          accessibilityRole="button"
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign in</Text>}
        </TouchableOpacity>

        {__DEV__ && <Text style={styles.hint}>Server: {API_BASE_URL}</Text>}
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", backgroundColor: colors.background, padding: 20 },
  card: { backgroundColor: colors.surface, borderRadius: 18, padding: 24 },
  title: { fontSize: 30, fontWeight: "700", color: colors.text },
  subtitle: { color: colors.secondary, marginTop: 4, marginBottom: 20 },
  input: {
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
    color: colors.text,
  },
  error: { color: colors.danger, marginBottom: 12 },
  button: { backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  hint: { marginTop: 16, color: colors.secondary, fontSize: 12, textAlign: "center" },
})
