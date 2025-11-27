import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  SafeAreaView, 
  KeyboardAvoidingView, 
  Platform,
  ScrollView,
  Alert,
  FlatList
} from 'react-native';
import Markdown from 'react-native-markdown-display';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
const DEFAULT_TEMPLATE = `# Título do Projeto

## Lista de Materiais
- Item 1
- Item 2
- Item 3
- Item 4
- Item 5

## Lista de medidos
- Altura: 
- Largura: 
- Comprimento: 
- Material Base: 
`;

export default function App() {
  const [viewMode, setViewMode] = useState('editor');
  const [text, setText] = useState(DEFAULT_TEMPLATE);
  const [notes, setNotes] = useState([]);
  const [currentId, setCurrentId] = useState(null);

  useEffect(() => {
    loadNotes();
  }, []);


  const loadNotes = async () => {
    try {
      const storedNotes = await AsyncStorage.getItem('@my_notes');
      if (storedNotes) setNotes(JSON.parse(storedNotes));
    } catch (e) {
      console.error(e);
    }
  };

  const saveNote = async () => {
    try {
      const firstLine = text.split('\n')[0].replace(/#\s/g, '').trim();
      const title = firstLine || 'Sem Título';
      
      const newNote = {
        id: currentId || Date.now().toString(),
        title: title.substring(0, 30),
        content: text,
        date: new Date().toLocaleDateString()
      };

      let updatedNotes;
      if (currentId) {
        updatedNotes = notes.map(n => n.id === currentId ? newNote : n);
      } else {
        updatedNotes = [newNote, ...notes];
        setCurrentId(newNote.id);
      }

      setNotes(updatedNotes);
      await AsyncStorage.setItem('@my_notes', JSON.stringify(updatedNotes));
      Alert.alert("Sucesso", "Nota salva!");
    } catch (e) {
      Alert.alert("Erro", "Não foi possível salvar.");
    }
  };

  const deleteNote = async (id) => {
    const filteredNotes = notes.filter(n => n.id !== id);
    setNotes(filteredNotes);
    await AsyncStorage.setItem('@my_notes', JSON.stringify(filteredNotes));
    
    if (currentId === id) {
      handleNewNote();
    }
  };

  const openNote = (note) => {
    setText(note.content);
    setCurrentId(note.id);
    setViewMode('editor');
  };

  const handleNewNote = () => {
    setText(DEFAULT_TEMPLATE);
    setCurrentId(null);
    setViewMode('editor');
  };

  const handleInsert = (syntax) => {
    setText((prev) => prev + `\n${syntax}`);
  };

  const renderNoteItem = ({ item }) => (
    <View style={styles.noteItemCard}>
      <TouchableOpacity style={{flex: 1}} onPress={() => openNote(item)}>
        <Text style={styles.noteTitle}>{item.title}</Text>
        <Text style={styles.noteDate}>{item.date}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => deleteNote(item.id)} style={styles.deleteBtn}>
        <MaterialCommunityIcons name="trash-can-outline" size={24} color="#ff4444" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      
      {/* --- Cabeçalho --- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setViewMode('list')} style={styles.headerBtn}>
           <MaterialCommunityIcons name="format-list-bulleted" size={28} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          {viewMode === 'list' ? 'Projetos Salvos' : (viewMode === 'preview' ? 'Visualizar' : 'Editando')}
        </Text>

        <View style={{flexDirection: 'row'}}>
          {viewMode !== 'list' && (
            <TouchableOpacity onPress={saveNote} style={styles.headerBtn}>
              <MaterialCommunityIcons name="content-save" size={28} color="#4a90e2" />
            </TouchableOpacity>
          )}
           {viewMode === 'list' && (
            <TouchableOpacity onPress={handleNewNote} style={styles.headerBtn}>
              <MaterialCommunityIcons name="plus" size={28} color="#4a90e2" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* --- Conteúdo --- */}
      <View style={styles.content}>
        
        {viewMode === 'list' ? (
          <FlatList
            data={notes}
            renderItem={renderNoteItem}
            keyExtractor={item => item.id}
            contentContainerStyle={{padding: 15}}
            ListEmptyComponent={<Text style={styles.emptyText}>Nenhum projeto salvo.</Text>}
          />
        ) : (
          <>
            <View style={styles.tabContainer}>
              <TouchableOpacity 
                style={[styles.tab, viewMode === 'editor' && styles.activeTab]} 
                onPress={() => setViewMode('editor')}>
                <Text style={[styles.tabText, viewMode === 'editor' && styles.activeTabText]}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.tab, viewMode === 'preview' && styles.activeTab]} 
                onPress={() => setViewMode('preview')}>
                <Text style={[styles.tabText, viewMode === 'preview' && styles.activeTabText]}>Visualizar</Text>
              </TouchableOpacity>
            </View>

            {viewMode === 'editor' ? (
              <KeyboardAvoidingView 
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
              >
                <TextInput
                  style={styles.input}
                  multiline
                  textAlignVertical="top"
                  value={text}
                  onChangeText={setText}
                  placeholder="Digite aqui..."
                  placeholderTextColor="#666"
                />
                {/* Toolbar Simplificada */}
                <View style={styles.toolbar}>
                  <TouchableOpacity onPress={() => handleInsert('**Negrito**')}><MaterialCommunityIcons name="format-bold" size={24} color="#fff" /></TouchableOpacity>
                  <TouchableOpacity onPress={() => handleInsert('- Lista')}><MaterialCommunityIcons name="format-list-bulleted" size={24} color="#fff" /></TouchableOpacity>
                  <TouchableOpacity onPress={() => handleInsert('## Subtítulo')}><MaterialCommunityIcons name="format-header-2" size={24} color="#fff" /></TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            ) : (
              <ScrollView style={styles.previewContainer}>
                <Markdown style={markdownStyles}>{text}</Markdown>
              </ScrollView>
            )}
          </>
        )}
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1e1e1e', paddingTop: Platform.OS === 'android' ? 30 : 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: '#252526', borderBottomWidth: 1, borderBottomColor: '#333' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  headerBtn: { padding: 5 },
  content: { flex: 1 },
  tabContainer: { flexDirection: 'row', backgroundColor: '#333', padding: 10, justifyContent: 'center' },
  tab: { paddingVertical: 6, paddingHorizontal: 30, borderRadius: 6, marginHorizontal: 5 },
  activeTab: { backgroundColor: '#4a90e2' },
  tabText: { color: '#aaa', fontWeight: '600' },
  activeTabText: { color: '#fff' },
  input: { flex: 1, color: '#eee', fontSize: 16, padding: 15, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  toolbar: { flexDirection: 'row', justifyContent: 'space-around', padding: 12, backgroundColor: '#252526', borderTopWidth: 1, borderTopColor: '#333' },
  previewContainer: { flex: 1, padding: 15, backgroundColor: '#fff' },
  noteItemCard: { backgroundColor: '#333', padding: 15, borderRadius: 8, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  noteTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  noteDate: { color: '#aaa', fontSize: 12 },
  deleteBtn: { padding: 8 },
  emptyText: { color: '#666', textAlign: 'center', marginTop: 50, fontSize: 16 }
});

const markdownStyles = {
  body: { color: '#333', fontSize: 16 },
  heading1: { fontSize: 24, color: '#2c3e50', marginBottom: 10, borderBottomWidth: 1, borderColor: '#eee', paddingBottom: 5 },
  heading2: { fontSize: 20, color: '#e67e22', marginTop: 15, marginBottom: 5, fontWeight: 'bold' },
  list_item: { marginBottom: 5 },
};