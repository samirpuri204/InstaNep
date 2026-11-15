group = "com.instanep"

patches {
    about {
        name = "InstaNep Patches"
        description = "Distraction-free Instagram: blocks the feed, stories, explore, reels, ads and suggestions, with a runtime toggle and an optional permanent lock. InstaNep is developed by Samir Puri."
        // Upstream project this fork is derived from. Replace with the InstaNep
        // fork's own repository URL once it is published.
        source = "https://github.com/jean-voila/FeurStagram"
        author = "Samir Puri"
        contact = "na"
        website = "https://samirpuri.com.np"
        license = "GPLv3"
    }
}

dependencies {
    // Provides app.morphe.util.* helpers (DOM, bytecode, references) used by the patches.
    implementation(libs.morphe.patches.library)
}

kotlin {
    compilerOptions {
        freeCompilerArgs.add("-Xcontext-parameters")
    }
}
