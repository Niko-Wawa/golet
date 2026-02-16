# FYP Code and Documentation Commentary Guide

Hi Kiro,  
This Markdown file will guide you to review and comment on my Final Year Project (FYP) code and documentation. I want you to annotate **all sections**, while keeping original organisational code intact, and maintaining my personal voice ("I").

---

## 1. General Instructions

1. Any code or documentation that is **original and organisational** (templates, provided examples, skeleton code) should be marked as:

```comment
# ORGANISATIONAL: original template or unmodified provided code

2. All personal development, modifications, and custom logic should be fully commented, explaining:

    Purpose of the code

    How it works

    References (external sources or AI assistance)

    Any adaptations made to external code

    Every iteration of the project should be documented. Include:

    User stories completed

    Testing results

    Lessons learned

    System evaluation

    Percentage breakdown of code sources:

    Own work

    External references (websites, tutorials, books)

    AI-assisted (ChatGPT, etc.)

Example comment format for external code:
# SOURCE: Capacitor Documentation - Core setup and configuration
# PURPOSE: Set up mobile app framework
# ADAPTATION: Adjusted to integrate with Next.js static exports

Example comment format for AI-assisted code:
# AI SOURCE: ChatGPT
# PURPOSE: Function to authenticate user via Supabase Email OTP
# NOTES: I fully understood and adapted this code to fit my app's authentication flow

3. Code Sections to Annotate

    For each code file, include comments like these:

3.1 Database / Backend
    # ORGANISATIONAL: Supabase client setup from documentation
    # PERSONAL: Authentication logic developed by me
    # EXTERNAL: Supabase Auth tutorial (URL or notes)
    # AI: Used ChatGPT to understand OTP verification flow

3.2 Frontend / UI
    # ORGANISATIONAL: Next.js template code
    # PERSONAL: Custom components I developed
    # EXTERNAL: YouTube tutorial: "Building a Native Mobile App with Next.js and Capacitor"

3.3 Mobile App / Capacitor
    # ORGANISATIONAL: Capacitor Android setup template
    # PERSONAL: Integration with Supabase storage
    # EXTERNAL: Capacitor documentation (link)

3.4 WSL & Android Build Tools
    # EXTERNAL: Microsoft WSL Android Development guide
    # NOTES: Used to configure SDK and Gradle for build

4. Documentation References

    Maintain a README.txt with full references:
    you can call it references.txt and put it into the mydocs folder

    - Capacitor Documentation - Core setup and configuration
    - Capacitor Android Guide - Android-specific setup
    - Next.js Static Exports - Required for Capacitor compatibility
    - Supabase Docs: JavaScript Client, Auth, RLS, Storage
    - WSL Android Development - Microsoft
    - Gradle Documentation
    - Android SDK Command-line Tools
    - YouTube: Building a Native Mobile App with Next.js and Capacitor
    - Reddit: r/webdev discussion on WSL
    - Stack Overflow research notes (no code copied)
    - ChatGPT conversations (document prompts/questions)

5. Style Notes for Kiro

    Keep my voice personal: I, my, me.

    Mark organisational code clearly.

    Explain purpose, sources, and adaptations for all other code.

    Keep references clear and consistent.