import React, { useMemo, useRef, useState, useEffect, useCallback, createContext, useContext } from "react";
import { View, Text, TouchableOpacity, Image, Animated, Dimensions, TouchableWithoutFeedback, StyleSheet } from "react-native";
import { NavigationContainer, useFocusEffect } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";

const Stack = createStackNavigator();
const DrawerWidth = Math.min(280, Math.floor(Dimensions.get("window").width * 0.8));

// ---------- App-level state to control the custom drawer ----------
const DrawerContext = createContext(null);
const useDrawer = () => useContext(DrawerContext);

// ---------- Screens ----------
function SplashScreen({ navigation }) {
  return (
    <View style={styles.center}>
      <TouchableOpacity onPress={() => navigation.replace("Detail")}>
        <Text style={styles.bigText}>Splash Screen</Text>
      </TouchableOpacity>
    </View>
  );
}

function TemplateScreen({ route }) {
  const title = route.name;
  return (
    <View style={styles.center}>
      <Text style={styles.bigText}>{title}</Text>
    </View>
  );
}

// ---------- Header (title press & right icon open drawer) ----------
function useHeaderOptions(title) {
  const { openDrawer } = useDrawer();
  return useMemo(
    () => ({
      headerStyle: { backgroundColor: "#DFDFDF", height: 60 },
      headerTitle: () => (
        <TouchableOpacity onPress={openDrawer} activeOpacity={0.7}>
          <Text style={{ fontSize: 20 }}>{title}</Text>
        </TouchableOpacity>
      ),
      headerRight: () => (
        <TouchableOpacity onPress={openDrawer} style={{ marginRight: 15 }}>
          <Ionicons name="ellipsis-vertical" size={24} color="black" />
        </TouchableOpacity>
      ),
    }),
    [openDrawer, title]
  );
}

// ---------- Custom Drawer ----------
function DrawerContent({ navigation, activeRouteName, setActiveRouteName, closeDrawer }) {
  const items = [
    {
      key: "Detail",
      label: "Detail",
      focusedIcon: { name: "document-text", solid: true },
      unfocusedIcon: { name: "document-text-outline", solid: false },
    },
    {
      key: "Profile",
      label: "Profile",
      focusedIcon: { name: "person", solid: true },
      unfocusedIcon: { name: "person-outline", solid: false },
    },
    {
      key: "Save",
      label: "Save",
      focusedIcon: { name: "save", solid: true },
      unfocusedIcon: { name: "save-outline", solid: false },
    },
  ];

  const Item = ({ item }) => {
    const focused = activeRouteName === item.key;
    const iconName = focused ? item.focusedIcon.name : item.unfocusedIcon.name;
    const color = focused ? "black" : "gray";

    return (
      <TouchableOpacity
        style={styles.drawerItem}
        activeOpacity={0.7}
        onPress={() => {
          setActiveRouteName(item.key);
          navigation.navigate(item.key);
          closeDrawer();
        }}
      >
        <Ionicons name={iconName} size={24} color={color} style={{ width: 28 }} />
        <Text style={[styles.drawerLabel, focused && { color: "black", fontWeight: "600" }]}>{item.label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.drawerHeader}>
        <Image
          source={{ uri: "https://i.ibb.co/yyzQ43h/KU-Logo-PNG.png" /* ตามใบงาน */ }}
          style={{ width: 80, height: 80, borderRadius: 40 }}
          resizeMode="cover"
        />
      </View>
      {items.map((it) => (
        <Item key={it.key} item={it} />
      ))}
    </View>
  );
}

// --------- Root with Stack + Custom Drawer Layer ----------
function Root() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeRouteName, setActiveRouteName] = useState("Detail");
  const translateX = useRef(new Animated.Value(-DrawerWidth)).current;

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: drawerOpen ? 0 : -DrawerWidth,
      useNativeDriver: true,
      bounciness: 6,
    }).start();
  }, [drawerOpen, translateX]);

  const drawerValue = useMemo(() => ({ openDrawer, closeDrawer }), [openDrawer, closeDrawer]);

  // For header options per screen
  const DetailHeader = useHeaderOptions("Detail");
  const ProfileHeader = useHeaderOptions("Profile");
  const SaveHeader = useHeaderOptions("Save");

  return (
    <DrawerContext.Provider value={drawerValue}>
      <View style={{ flex: 1 }}>
        <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShadowVisible: false }}>
          <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Detail" component={TemplateScreen} options={DetailHeader} />
          <Stack.Screen name="Profile" component={TemplateScreen} options={ProfileHeader} />
          <Stack.Screen name="Save" component={TemplateScreen} options={SaveHeader} />
        </Stack.Navigator>

        {/* Overlay + Drawer Panel */}
        {/* กดนอกเมนูเพื่อปิด */}
        {drawerOpen && (
          <TouchableWithoutFeedback onPress={closeDrawer}>
            <View style={styles.backdrop} />
          </TouchableWithoutFeedback>
        )}
        <Animated.View
          style={[
            styles.drawerPanel,
            {
              width: DrawerWidth,
              transform: [{ translateX }],
            },
          ]}
          pointerEvents="box-none"
        >
          <DrawerContent
            activeRouteName={activeRouteName}
            setActiveRouteName={setActiveRouteName}
            navigation={/* pass a minimal navigation api via a tiny shim */ {
              navigate: (name) => {
                // we need access to real nav; easiest: lift NavigationContainer here
              },
            }}
            closeDrawer={closeDrawer}
          />
        </Animated.View>
      </View>
    </DrawerContext.Provider>
  );
}

// ---------- We need access to navigation inside DrawerContent ----------
// วิธีง่ายสุด: ห่อ Root ด้วย NavigationContainer แล้วส่ง navigation จริงให้ DrawerContent
export default function App() {
  return (
    <NavigationContainer>
      <AppWithRealNav />
    </NavigationContainer>
  );
}

function AppWithRealNav() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeRouteName, setActiveRouteName] = useState("Detail");
  const translateX = useRef(new Animated.Value(-DrawerWidth)).current;
  const navRef = useRef();

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: drawerOpen ? 0 : -DrawerWidth,
      useNativeDriver: true,
      bounciness: 6,
    }).start();
  }, [drawerOpen, translateX]);

  const drawerValue = useMemo(() => ({ openDrawer, closeDrawer }), [openDrawer, closeDrawer]);

  const useHeaderOptions = (title) =>
    useMemo(
      () => ({
        headerStyle: { backgroundColor: "#DFDFDF", height: 60 },
        headerTitle: () => (
          <TouchableOpacity onPress={openDrawer} activeOpacity={0.7}>
            <Text style={{ fontSize: 20 }}>{title}</Text>
          </TouchableOpacity>
        ),
        headerRight: () => (
          <TouchableOpacity onPress={openDrawer} style={{ marginRight: 15 }}>
            <Ionicons name="ellipsis-vertical" size={24} color="black" />
          </TouchableOpacity>
        ),
      }),
      [openDrawer]
    );

  const DetailHeader = useHeaderOptions("Detail");
  const ProfileHeader = useHeaderOptions("Profile");
  const SaveHeader = useHeaderOptions("Save");

  return (
    <DrawerContext.Provider value={drawerValue}>
      <View style={{ flex: 1 }}>
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{ headerShadowVisible: false }}
          ref={navRef}
        >
          <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
          <Stack.Screen
            name="Detail"
            component={TemplateScreen}
            options={DetailHeader}
            listeners={{
              focus: () => setActiveRouteName("Detail"),
            }}
          />
          <Stack.Screen
            name="Profile"
            component={TemplateScreen}
            options={ProfileHeader}
            listeners={{
              focus: () => setActiveRouteName("Profile"),
            }}
          />
          <Stack.Screen
            name="Save"
            component={TemplateScreen}
            options={SaveHeader}
            listeners={{
              focus: () => setActiveRouteName("Save"),
            }}
          />
        </Stack.Navigator>

        {drawerOpen && (
          <TouchableWithoutFeedback onPress={closeDrawer}>
            <View style={styles.backdrop} />
          </TouchableWithoutFeedback>
        )}
        <Animated.View style={[styles.drawerPanel, { width: DrawerWidth, transform: [{ translateX }] }]}>
          <View style={{ flex: 1 }}>
            <View style={styles.drawerHeader}>
              <Image
                source={{ uri: "https://i.ibb.co/yyzQ43h/KU-Logo-PNG.png" }}
                style={{ width: 80, height: 80, borderRadius: 40 }}
                resizeMode="cover"
              />
            </View>

            {/* รายการเมนู 3 ตัว แสดงไอคอนต่างกันเมื่อเลือก/ไม่เลือก ตามใบงาน */}
            {[
              { key: "Detail", label: "Detail", focused: "document-text", unfocused: "document-text-outline" },
              { key: "Profile", label: "Profile", focused: "person", unfocused: "person-outline" },
              { key: "Save", label: "Save", focused: "save", unfocused: "save-outline" },
            ].map((it) => {
              const focused = activeRouteName === it.key;
              return (
                <TouchableOpacity
                  key={it.key}
                  style={styles.drawerItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    navRef.current?.navigate(it.key);
                    closeDrawer();
                  }}
                >
                  <Ionicons name={focused ? it.focused : it.unfocused} size={24} color={focused ? "black" : "gray"} style={{ width: 28 }} />
                  <Text style={[styles.drawerLabel, focused && { color: "black", fontWeight: "600" }]}>{it.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </DrawerContext.Provider>
  );
}

// ---------- Styles ----------
const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  bigText: { fontSize: 30 },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  drawerPanel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#fff",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  drawerHeader: {
    alignItems: "center",
    paddingVertical: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#eee",
    marginBottom: 8,
  },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  drawerLabel: { marginLeft: 10, fontSize: 16, color: "gray" },
});
