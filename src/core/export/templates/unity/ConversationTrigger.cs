using System;
using UnityEngine;
using UnityEngine.Events;

namespace __NAMESPACE__
{
    /// <summary>A conversation of the story (one of StoryInfo.Conversations): the Inspector shows a list to pick from.</summary>
    public class StoryConversationAttribute : PropertyAttribute { }

    /// <summary>
    /// Conversation Trigger: put it on someone the player can talk to. When the player walks into this object's trigger
    /// collider (or you call Talk()), it starts the conversation, if it's open: what its @opens needs holds (an item,
    /// a clue, a value). Indicator (a "!" over their head, say) is shown only while the conversation is open, so the
    /// player can see who has something to say. Tick Game Is The World on the NarrativeController, so the dialogue hands
    /// back to the game when the conversation ends instead of listing the others.
    /// </summary>
    [AddComponentMenu("Pen to Ink/__MENU_TITLE__/Conversation Trigger")]
    public class NarrativeConversationTrigger : MonoBehaviour
    {
        [Tooltip("The story. Empty uses the one in the scene.")]
        public NarrativeController story;
        [StoryConversation, Tooltip("The conversation this character starts.")]
        public string conversation = "";
        [Tooltip("Talk when an object with this tag walks into the trigger collider. Empty: only when you call Talk().")]
        public string playerTag = "Player";
        [Tooltip("Optional object shown only while the conversation is open, e.g. a \"!\" over their head.")]
        public GameObject indicator;

        [Tooltip("The conversation started.")]
        public UnityEvent started = new UnityEvent();
        [Tooltip("The conversation ended: back in the world, at an exit to the game, or the story ended.")]
        public UnityEvent finished = new UnityEvent();
        [Tooltip("The player tried to talk while the conversation was closed: what it still needs, in words.")]
        public NarrativeController.TextEvent closed = new NarrativeController.TextEvent();

        bool active;

        /// <summary>Whether Talk() would start the conversation now.</summary>
        public bool IsOpen => Controller() != null && Controller().IsConversationOpen(conversation);

        void OnEnable()
        {
            var s = Controller();
            if (s == null) return;
            s.WorldReached += OnWorld;
            s.ExitReached += OnExit;
            s.StoryEnded += OnFinished;
            s.VariableChanged += OnVariable;
            s.Restarted += Refresh;
            Refresh();
        }

        void OnDisable()
        {
            if (story == null) return;
            story.WorldReached -= OnWorld;
            story.ExitReached -= OnExit;
            story.StoryEnded -= OnFinished;
            story.VariableChanged -= OnVariable;
            story.Restarted -= Refresh;
        }

#if NARRATIVE_BRIDGE_PHYSICS
        void OnTriggerEnter(Collider other) { if (IsPlayer(other.gameObject)) Talk(); }
#endif
#if NARRATIVE_BRIDGE_PHYSICS_2D
        void OnTriggerEnter2D(Collider2D other) { if (IsPlayer(other.gameObject)) Talk(); }
#endif

        bool IsPlayer(GameObject other) => !string.IsNullOrEmpty(playerTag) && other.CompareTag(playerTag);

        /// <summary>Starts the conversation if it's open (e.g. from your own "talk" button).</summary>
        public void Talk()
        {
            var s = Controller();
            if (s == null || active) return;
            if (!s.IsConversationOpen(conversation))
            {
                closed.Invoke(string.Join(", ", s.ConversationNeeds(conversation)));
                return;
            }
            active = true;
            if (s.StartConversation(conversation)) started.Invoke();
            else active = false;
        }

        /// <summary>Shows or hides the indicator for whether the conversation is open now.</summary>
        public void Refresh()
        {
            if (indicator != null) indicator.SetActive(!active && IsOpen);
        }

        void OnVariable(string name, object value) => Refresh();
        void OnWorld(string left) => OnFinished();
        void OnExit(string exit) => OnFinished();

        void OnFinished()
        {
            if (active)
            {
                active = false;
                finished.Invoke();
            }
            Refresh();
        }

        NarrativeController Controller()
        {
            if (story == null) story = FindAnyController();
            return story;
        }

        static NarrativeController FindAnyController()
        {
#if UNITY_2023_1_OR_NEWER
            return UnityEngine.Object.FindFirstObjectByType<NarrativeController>();
#else
            return UnityEngine.Object.FindObjectOfType<NarrativeController>();
#endif
        }

        void OnValidate()
        {
            if (!string.IsNullOrEmpty(conversation) && Array.IndexOf(StoryInfo.Conversations, conversation) < 0)
                Debug.LogWarning("[NarrativeBridge] Conversation Trigger on " + name + ": the story has no conversation called " + conversation + ".", this);
        }
    }
}
