import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import { Card, Text, Button, Snackbar, ActivityIndicator } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { AuthContext } from '../context/AuthContext';
import { kycAPI } from '../services/api';

export default function KYCScreen({ navigation }) {
  const { user } = React.useContext(AuthContext);
  const [idDocument, setIdDocument] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [kycStatus, setKycStatus] = useState(false);

  useEffect(() => {
    loadKycStatus();
  }, []);

  const loadKycStatus = async () => {
    try {
      const response = await kycAPI.getStatus();
      setKycStatus(response.data.kyc_verified);
    } catch (error) {
      console.error('Error loading KYC status:', error);
    }
  };

  const takeIdDocument = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Camera permission is required to take a photo of your ID document');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8, // Reduced quality to reduce file size
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setIdDocument(result.assets[0]);
      }
    } catch (error) {
      console.error('Error taking ID document photo:', error);
      setError('Failed to take photo. Please try again.');
    }
  };

  const takeSelfie = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Camera permission is required to take a selfie');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8, // Reduced quality to reduce file size
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setSelfie(result.assets[0]);
      }
    } catch (error) {
      console.error('Error taking selfie:', error);
      setError('Failed to take photo. Please try again.');
    }
  };

  const handleSubmit = async () => {
    if (!idDocument || !selfie) {
      setError('Please take both ID document photo and selfie');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      
      // Add ID document
      formData.append('idDocument', {
        uri: idDocument.uri,
        type: idDocument.mimeType || 'image/jpeg',
        name: idDocument.name || 'id-document.jpg',
      });

      // Add selfie
      formData.append('selfie', {
        uri: selfie.uri,
        type: 'image/jpeg',
        name: 'selfie.jpg',
      });

      await kycAPI.submit(formData);
      setSuccess('KYC documents submitted successfully! Waiting for admin approval.');
      setIdDocument(null);
      setSelfie(null);
      await loadKycStatus();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit KYC documents');
    } finally {
      setSubmitting(false);
    }
  };

  if (kycStatus) {
    return (
      <ScrollView style={styles.container}>
        <Card style={styles.statusCard}>
          <Card.Content>
            <Text variant="headlineSmall" style={styles.verifiedText}>
              ✓ KYC Verified
            </Text>
            <Text variant="bodyMedium" style={styles.statusMessage}>
              Your identity has been verified. You can now use all wallet features.
            </Text>
          </Card.Content>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.title}>
            KYC Verification
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Please take a photo of your ID document and a selfie for verification
          </Text>

          <View style={styles.uploadSection}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              ID Document
            </Text>
            {idDocument ? (
              <View style={styles.previewContainer}>
                <Image source={{ uri: idDocument.uri }} style={styles.idDocumentPreview} />
                <Button
                  mode="outlined"
                  icon="camera"
                  onPress={takeIdDocument}
                  style={styles.changeButton}
                >
                  Retake Photo
                </Button>
              </View>
            ) : (
              <Button
                mode="outlined"
                icon="camera"
                onPress={takeIdDocument}
                style={styles.uploadButton}
              >
                Take Photo of ID Document
              </Button>
            )}
          </View>

          <View style={styles.uploadSection}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Selfie Photo
            </Text>
            {selfie ? (
              <View style={styles.previewContainer}>
                <Image source={{ uri: selfie.uri }} style={styles.selfiePreview} />
                <Button
                  mode="outlined"
                  icon="camera"
                  onPress={takeSelfie}
                  style={styles.changeButton}
                >
                  Retake Selfie
                </Button>
              </View>
            ) : (
              <Button
                mode="outlined"
                icon="camera"
                onPress={takeSelfie}
                style={styles.uploadButton}
              >
                Take Selfie
              </Button>
            )}
          </View>

          <Button
            mode="contained"
            onPress={handleSubmit}
            loading={submitting}
            disabled={submitting || !idDocument || !selfie}
            style={styles.submitButton}
          >
            Submit for Verification
          </Button>

          <Text variant="bodySmall" style={styles.note}>
            Please ensure the ID document is clear and readable. Your face must be clearly visible in the selfie. Your documents will be reviewed by an admin. You'll be notified once verification is complete.
          </Text>
        </Card.Content>
      </Card>

      <Snackbar
        visible={!!error}
        onDismiss={() => setError('')}
        duration={3000}
      >
        {error}
      </Snackbar>

      <Snackbar
        visible={!!success}
        onDismiss={() => setSuccess('')}
        duration={3000}
        style={styles.successSnackbar}
      >
        {success}
      </Snackbar>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  card: {
    margin: 16,
  },
  statusCard: {
    margin: 16,
    backgroundColor: '#4caf50',
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    color: '#666',
    marginBottom: 24,
  },
  uploadSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    fontWeight: '500',
  },
  uploadButton: {
    marginTop: 8,
  },
  previewContainer: {
    marginTop: 8,
  },
  selfiePreview: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignSelf: 'center',
    marginBottom: 12,
  },
  idDocumentPreview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
    resizeMode: 'contain',
    backgroundColor: '#f0f0f0',
  },
  changeButton: {
    marginTop: 8,
  },
  submitButton: {
    marginTop: 8,
    paddingVertical: 8,
  },
  note: {
    marginTop: 16,
    color: '#666',
    fontStyle: 'italic',
  },
  verifiedText: {
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statusMessage: {
    color: '#fff',
    opacity: 0.9,
  },
  successSnackbar: {
    backgroundColor: '#4caf50',
  },
});
